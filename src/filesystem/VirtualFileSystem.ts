import {
  canCreateInDir,
  canWriteToNode,
  isWritablePath,
  type VfsDirNode,
  type VfsFileNode,
  type VfsNode,
} from './Permissions';
import {
  normalizePosixPath,
  normalizeWindowsPath,
  parentAndBase,
} from './PathResolver';
import { createInitialVfsRoot } from './portfolioTree';

const MAX_FILE_BYTES = 256 * 1024;
const MAX_WORKSPACE_NODES = 500;

export interface VfsOpResult<T = void> {
  ok: boolean;
  value?: T;
  error?: string;
}

export interface PersistedWorkspaceSnapshot {
  workspace: VfsDirNode;
  tmp: VfsDirNode;
}

function nowStamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function countNodes(node: VfsNode): number {
  if (node.type !== 'dir') return 1;
  return 1 + Object.values(node.children).reduce((sum, ch) => sum + countNodes(ch), 0);
}

function cloneNode<T extends VfsNode>(node: T): T {
  return JSON.parse(JSON.stringify(node)) as T;
}

export class VirtualFileSystem {
  private root: VfsDirNode;

  constructor(snapshot?: PersistedWorkspaceSnapshot | null) {
    this.root = createInitialVfsRoot();
    if (snapshot) {
      this.applySnapshot(snapshot);
    }
  }

  exportSnapshot(): PersistedWorkspaceSnapshot {
    const home = this.root.children.home as VfsDirNode;
    const zain = home.children.zain as VfsDirNode;
    return {
      workspace: cloneNode(zain.children.workspace as VfsDirNode),
      tmp: cloneNode(this.root.children.tmp as VfsDirNode),
    };
  }

  applySnapshot(snapshot: PersistedWorkspaceSnapshot): void {
    const home = this.root.children.home as VfsDirNode;
    const zain = home.children.zain as VfsDirNode;
    if (snapshot.workspace && snapshot.workspace.type === 'dir') {
      zain.children.workspace = cloneNode(snapshot.workspace);
      zain.children.workspace.readOnly = false;
    }
    if (snapshot.tmp && snapshot.tmp.type === 'dir') {
      this.root.children.tmp = cloneNode(snapshot.tmp);
      this.root.children.tmp.readOnly = false;
    }
  }

  resetWorkspace(): void {
    const fresh = createInitialVfsRoot();
    const freshHome = fresh.children.home as VfsDirNode;
    const freshZain = freshHome.children.zain as VfsDirNode;
    const home = this.root.children.home as VfsDirNode;
    const zain = home.children.zain as VfsDirNode;
    zain.children.workspace = cloneNode(freshZain.children.workspace as VfsDirNode);
    this.root.children.tmp = cloneNode(fresh.children.tmp as VfsDirNode);
  }

  resolvePath(input: string, cwd: string, caseInsensitive = false): { path: string; node: VfsNode | null } {
    const target = caseInsensitive
      ? normalizeWindowsPath(input, cwd)
      : normalizePosixPath(input, cwd);

    if (target === '/') return { path: '/', node: this.root };
    const segments = target.slice(1).split('/');
    let curr: VfsNode = this.root;
    const resolvedParts: string[] = [];

    for (const seg of segments) {
      if (curr.type !== 'dir') {
        return { path: target, node: null };
      }
      if (!caseInsensitive) {
        const next: VfsNode | undefined = curr.children[seg];
        if (!next) return { path: target, node: null };
        curr = next;
        resolvedParts.push(seg);
      } else {
        const lower = seg.toLowerCase();
        const matchKey: string | undefined = Object.keys(curr.children).find(
          (k) => k.toLowerCase() === lower
        );
        if (!matchKey) return { path: target, node: null };
        curr = curr.children[matchKey];
        resolvedParts.push(matchKey);
      }
    }

    return { path: '/' + resolvedParts.join('/'), node: curr };
  }

  getNode(posixPath: string, caseInsensitive = false): VfsNode | null {
    return this.resolvePath(posixPath, '/', caseInsensitive).node;
  }

  listDir(posixPath: string, caseInsensitive = false): VfsOpResult<VfsNode[]> {
    const { node } = this.resolvePath(posixPath, '/', caseInsensitive);
    if (!node) return { ok: false, error: 'No such file or directory' };
    if (node.type !== 'dir') return { ok: true, value: [node] };
    return {
      ok: true,
      value: Object.values(node.children).sort((a, b) => a.name.localeCompare(b.name)),
    };
  }

  private checkCapacity(): boolean {
    const snap = this.exportSnapshot();
    return countNodes(snap.workspace) + countNodes(snap.tmp) < MAX_WORKSPACE_NODES;
  }

  writeFile(
    rawPath: string,
    cwd: string,
    content: string,
    options: { append?: boolean; caseInsensitive?: boolean } = {}
  ): VfsOpResult {
    const norm = options.caseInsensitive
      ? normalizeWindowsPath(rawPath, cwd)
      : normalizePosixPath(rawPath, cwd);

    if (new TextEncoder().encode(content).length > MAX_FILE_BYTES) {
      return { ok: false, error: 'File size exceeds 256KB sandbox limit' };
    }

    const existing = this.resolvePath(norm, '/', options.caseInsensitive);
    if (existing.node) {
      if (existing.node.type !== 'file') {
        return { ok: false, error: existing.node.type === 'dir' ? 'Is a directory' : 'Permission denied' };
      }
      if (!canWriteToNode(existing.node, existing.path)) {
        return { ok: false, error: 'Permission denied (read-only portfolio filesystem)' };
      }
      const nextContent = options.append ? existing.node.content + content : content;
      if (new TextEncoder().encode(nextContent).length > MAX_FILE_BYTES) {
        return { ok: false, error: 'File size exceeds 256KB sandbox limit' };
      }
      existing.node.content = nextContent;
      existing.node.size = new TextEncoder().encode(nextContent).length;
      existing.node.modifiedAt = nowStamp();
      return { ok: true };
    }

    const { parent, base } = parentAndBase(norm);
    if (!base) return { ok: false, error: 'Invalid file path' };
    const parentResolved = this.resolvePath(parent, '/', options.caseInsensitive);
    if (!parentResolved.node) return { ok: false, error: 'No such file or directory' };
    if (parentResolved.node.type !== 'dir') return { ok: false, error: 'Not a directory' };
    if (!canCreateInDir(parentResolved.path)) {
      return {
        ok: false,
        error: "Permission denied (read-only portfolio directory; run 'cd workspace' for writable sandbox)",
      };
    }
    if (!this.checkCapacity()) {
      return { ok: false, error: 'Workspace node limit reached' };
    }

    const newFile: VfsFileNode = {
      name: base,
      type: 'file',
      readOnly: false,
      mode: 'rw-r--r--',
      owner: 'zain',
      group: 'zain',
      modifiedAt: nowStamp(),
      size: new TextEncoder().encode(content).length,
      content,
      mimeType: 'text/plain',
    };
    parentResolved.node.children[base] = newFile;
    return { ok: true };
  }

  touch(rawPath: string, cwd: string, caseInsensitive = false): VfsOpResult {
    const resolved = this.resolvePath(rawPath, cwd, caseInsensitive);
    if (resolved.node) {
      if (!canWriteToNode(resolved.node, resolved.path)) {
        return { ok: false, error: 'Permission denied (read-only portfolio filesystem)' };
      }
      resolved.node.modifiedAt = nowStamp();
      return { ok: true };
    }
    return this.writeFile(rawPath, cwd, '', { caseInsensitive });
  }

  mkdir(
    rawPath: string,
    cwd: string,
    options: { recursive?: boolean; caseInsensitive?: boolean } = {}
  ): VfsOpResult {
    const norm = options.caseInsensitive
      ? normalizeWindowsPath(rawPath, cwd)
      : normalizePosixPath(rawPath, cwd);
    const existing = this.resolvePath(norm, '/', options.caseInsensitive);
    if (existing.node) {
      return options.recursive && existing.node.type === 'dir'
        ? { ok: true }
        : { ok: false, error: 'File exists' };
    }

    if (!isWritablePath(norm)) {
      return {
        ok: false,
        error: "Permission denied (read-only portfolio directory; run 'cd workspace' for writable sandbox)",
      };
    }

    const segments = norm.slice(1).split('/');
    let curr: VfsDirNode = this.root;
    let built = '';

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      built += '/' + seg;
      const isLast = i === segments.length - 1;
      const key = options.caseInsensitive
        ? Object.keys(curr.children).find((k) => k.toLowerCase() === seg.toLowerCase()) ?? seg
        : seg;

      const child = curr.children[key];
      if (!child) {
        if (!isLast && !options.recursive) {
          return { ok: false, error: 'No such file or directory' };
        }
        if (!canCreateInDir(built)) {
          return { ok: false, error: 'Permission denied' };
        }
        if (!this.checkCapacity()) {
          return { ok: false, error: 'Workspace node limit reached' };
        }
        const created: VfsDirNode = {
          name: seg,
          type: 'dir',
          readOnly: false,
          mode: 'rwxr-xr-x',
          owner: 'zain',
          group: 'zain',
          modifiedAt: nowStamp(),
          size: 4096,
          children: {},
        };
        curr.children[seg] = created;
        curr = created;
      } else if (child.type !== 'dir') {
        return { ok: false, error: 'Not a directory' };
      } else {
        curr = child;
      }
    }
    return { ok: true };
  }

  rmdir(rawPath: string, cwd: string, caseInsensitive = false): VfsOpResult {
    const resolved = this.resolvePath(rawPath, cwd, caseInsensitive);
    if (!resolved.node) return { ok: false, error: 'No such file or directory' };
    if (resolved.node.type !== 'dir') return { ok: false, error: 'Not a directory' };
    if (resolved.path === '/home/zain/workspace' || resolved.path === '/tmp' || !canWriteToNode(resolved.node, resolved.path)) {
      return { ok: false, error: 'Permission denied' };
    }
    if (Object.keys(resolved.node.children).length > 0) {
      return { ok: false, error: 'Directory not empty' };
    }
    const { parent, base } = parentAndBase(resolved.path);
    const parentNode = this.getNode(parent) as VfsDirNode;
    delete parentNode.children[base];
    return { ok: true };
  }

  remove(
    rawPath: string,
    cwd: string,
    options: { recursive?: boolean; force?: boolean; caseInsensitive?: boolean } = {}
  ): VfsOpResult {
    const resolved = this.resolvePath(rawPath, cwd, options.caseInsensitive);
    if (!resolved.node) {
      return options.force ? { ok: true } : { ok: false, error: 'No such file or directory' };
    }
    if (resolved.path === '/home/zain/workspace' || resolved.path === '/tmp') {
      return { ok: false, error: 'Permission denied (cannot remove root sandbox directory)' };
    }
    if (!canWriteToNode(resolved.node, resolved.path)) {
      return { ok: false, error: 'Permission denied (read-only portfolio filesystem)' };
    }
    if (resolved.node.type === 'dir' && !options.recursive) {
      return { ok: false, error: 'Is a directory' };
    }
    const { parent, base } = parentAndBase(resolved.path);
    const parentNode = this.getNode(parent) as VfsDirNode;
    delete parentNode.children[base];
    return { ok: true };
  }

  copy(
    srcRaw: string,
    destRaw: string,
    cwd: string,
    options: { recursive?: boolean; caseInsensitive?: boolean } = {}
  ): VfsOpResult {
    const src = this.resolvePath(srcRaw, cwd, options.caseInsensitive);
    if (!src.node) return { ok: false, error: 'No such file or directory' };
    if (src.node.type === 'dir' && !options.recursive) {
      return { ok: false, error: 'omitting directory (use -r)' };
    }
    if (src.node.type === 'image') {
      return { ok: false, error: 'Copying protected portfolio images is not permitted' };
    }

    const destNorm = options.caseInsensitive
      ? normalizeWindowsPath(destRaw, cwd)
      : normalizePosixPath(destRaw, cwd);
    const destResolved = this.resolvePath(destNorm, '/', options.caseInsensitive);

    let targetParentPath: string;
    let targetName: string;

    if (destResolved.node && destResolved.node.type === 'dir') {
      targetParentPath = destResolved.path;
      targetName = src.node.name;
    } else {
      const pb = parentAndBase(destNorm);
      targetParentPath = pb.parent;
      targetName = pb.base;
    }

    const targetParent = this.resolvePath(targetParentPath, '/', options.caseInsensitive);
    if (!targetParent.node || targetParent.node.type !== 'dir') {
      return { ok: false, error: 'No such file or directory' };
    }
    if (!canCreateInDir(targetParent.path)) {
      return { ok: false, error: 'Permission denied (read-only portfolio filesystem)' };
    }
    if (!this.checkCapacity()) {
      return { ok: false, error: 'Workspace node limit reached' };
    }

    const copyTree = (node: VfsNode, newName: string): VfsNode => {
      if (node.type === 'dir') {
        const clonedChildren: Record<string, VfsNode> = {};
        for (const [k, v] of Object.entries(node.children)) {
          if (v.type !== 'image') {
            clonedChildren[k] = copyTree(v, k);
          }
        }
        return {
          ...node,
          name: newName,
          readOnly: false,
          mode: 'rwxr-xr-x',
          modifiedAt: nowStamp(),
          children: clonedChildren,
        };
      }
      return {
        ...cloneNode(node),
        name: newName,
        readOnly: false,
        mode: 'rw-r--r--',
        modifiedAt: nowStamp(),
      };
    };

    targetParent.node.children[targetName] = copyTree(src.node, targetName);
    return { ok: true };
  }

  move(srcRaw: string, destRaw: string, cwd: string, caseInsensitive = false): VfsOpResult {
    const src = this.resolvePath(srcRaw, cwd, caseInsensitive);
    if (!src.node) return { ok: false, error: 'No such file or directory' };
    if (src.path === '/home/zain/workspace' || src.path === '/tmp' || !canWriteToNode(src.node, src.path)) {
      return { ok: false, error: 'Permission denied (read-only portfolio filesystem)' };
    }
    const cpRes = this.copy(srcRaw, destRaw, cwd, { recursive: true, caseInsensitive });
    if (!cpRes.ok) return cpRes;
    return this.remove(src.path, '/', { recursive: true, caseInsensitive });
  }

  expandGlob(pattern: string, cwd: string, caseInsensitive = false): string[] {
    if (!/[*?]/.test(pattern)) return [pattern];
    const norm = caseInsensitive
      ? normalizeWindowsPath(pattern, cwd)
      : normalizePosixPath(pattern, cwd);
    const { parent, base } = parentAndBase(norm);
    const dirRes = this.listDir(parent, caseInsensitive);
    if (!dirRes.ok || !dirRes.value) return [pattern];

    const regexStr = '^' + base.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$';
    const re = new RegExp(regexStr, caseInsensitive ? 'i' : '');
    const includeHidden = base.startsWith('.');
    const matches = dirRes.value
      .filter((n) => (includeHidden || !n.name.startsWith('.')) && re.test(n.name))
      .map((n) => (parent === '/' ? `/${n.name}` : `${parent}/${n.name}`));

    return matches.length > 0 ? matches : [pattern];
  }
}
