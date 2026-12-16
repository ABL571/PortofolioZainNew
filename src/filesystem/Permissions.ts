export type NodeType = 'dir' | 'file' | 'image';

export interface VfsNodeBase {
  name: string;
  type: NodeType;
  readOnly: boolean;
  mode: string;
  owner: string;
  group: string;
  modifiedAt: string;
  size: number;
}

export interface VfsDirNode extends VfsNodeBase {
  type: 'dir';
  children: Record<string, VfsNode>;
}

export interface VfsFileNode extends VfsNodeBase {
  type: 'file';
  content: string;
  mimeType: string;
}

export interface VfsImageNode extends VfsNodeBase {
  type: 'image';
  assetUrl: string;
  screenshotId: string;
  caption: string;
  altText: string;
  mimeType: 'image/webp';
}

export type VfsNode = VfsDirNode | VfsFileNode | VfsImageNode;

export function isWritablePath(normalizedPosixPath: string): boolean {
  return (
    normalizedPosixPath === '/home/zain/workspace' ||
    normalizedPosixPath.startsWith('/home/zain/workspace/') ||
    normalizedPosixPath === '/tmp' ||
    normalizedPosixPath.startsWith('/tmp/')
  );
}

export function canWriteToNode(node: VfsNode, normalizedPath: string): boolean {
  return !node.readOnly && isWritablePath(normalizedPath);
}

export function canCreateInDir(dirPath: string): boolean {
  return isWritablePath(dirPath);
}
