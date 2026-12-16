import { describe, expect, it } from 'vitest';
import { normalizePosixPath, normalizeWindowsPath, posixToWindowsPath } from '../filesystem/PathResolver';
import { VirtualFileSystem } from '../filesystem/VirtualFileSystem';

describe('VirtualFileSystem & PathResolver', () => {
  it('normalizes relative, absolute, tilde, and traversal paths safely', () => {
    expect(normalizePosixPath('../../../etc/os-release', '/home/zain/projects')).toBe('/etc/os-release');
    expect(normalizePosixPath('../../../../../../../', '/home/zain')).toBe('/');
    expect(normalizePosixPath('~/projects/showroom-os', '/tmp')).toBe('/home/zain/projects/showroom-os');
    expect(normalizeWindowsPath('C:\\Users\\Zain\\Projects\\Showroom-OS', '/home/zain')).toBe(
      '/home/zain/Projects/Showroom-OS'
    );
    expect(posixToWindowsPath('/home/zain/projects/cloom')).toBe('C:\\Users\\Zain\\projects\\cloom');
  });

  it('protects read-only portfolio files from modification and deletion', () => {
    const vfs = new VirtualFileSystem();
    expect(vfs.writeFile('/home/zain/about.txt', '/home/zain', 'hacked').ok).toBe(false);
    expect(vfs.remove('/home/zain/about.txt', '/home/zain').ok).toBe(false);
    expect(vfs.mkdir('/home/zain/projects/fake', '/home/zain').ok).toBe(false);
    expect(vfs.move('/home/zain/README.md', '/home/zain/workspace/README.md', '/home/zain').ok).toBe(false);
    expect(vfs.copy('/home/zain/projects/cloom/screenshots/dashboard.webp', '/home/zain/workspace/d.webp', '/home/zain').ok).toBe(false);
  });

  it('allows full CRUD inside ~/workspace and resets cleanly without affecting portfolio files', () => {
    const vfs = new VirtualFileSystem();
    expect(vfs.mkdir('workspace/sub/deep', '/home/zain', { recursive: true }).ok).toBe(true);
    expect(vfs.writeFile('workspace/sub/deep/test.txt', '/home/zain', 'hello').ok).toBe(true);
    expect(vfs.copy('workspace/sub/deep/test.txt', 'workspace/copy.txt', '/home/zain').ok).toBe(true);
    expect(vfs.move('workspace/copy.txt', 'workspace/moved.txt', '/home/zain').ok).toBe(true);
    const moved = vfs.getNode('/home/zain/workspace/moved.txt');
    expect(moved?.type === 'file' ? moved.content : '').toBe('hello');

    vfs.resetWorkspace();
    expect(vfs.getNode('/home/zain/workspace/moved.txt')).toBeNull();
    expect(vfs.getNode('/home/zain/about.txt')).not.toBeNull();
  });

  it('indexes only verified sanitized screenshots and excludes WMS error or fake hunirasa images', () => {
    const vfs = new VirtualFileSystem();
    expect(vfs.listDir('/home/zain/projects/showroom-os/erp/screenshots').value?.map((n) => n.name)).toEqual(['erp.webp']);
    expect(vfs.listDir('/home/zain/projects/showroom-os/wms/screenshots').value).toEqual([]);
    expect(vfs.listDir('/home/zain/projects/hunirasa-erp/screenshots').value).toEqual([]);
    expect(vfs.listDir('/home/zain/projects/cloom/screenshots').value?.map((n) => n.name)).toEqual(['dashboard.webp']);
  });
});
