import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { ConnectorReleasesService } from './connector-releases.service';

describe('ConnectorReleasesService', () => {
  const service = new ConnectorReleasesService();
  let folder: string;

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), 'releases-'));
    process.env.CONNECTOR_RELEASES_DIR = folder;
  });
  afterEach(() => {
    delete process.env.CONNECTOR_RELEASES_DIR;
    rmSync(folder, { recursive: true, force: true });
  });

  it('is empty before anything is published', () => {
    expect(service.list()).toEqual([]);
  });

  it('lists only releases whose file is present', () => {
    writeFileSync(join(folder, 'a.msi'), 'x');
    writeFileSync(join(folder, 'releases.json'), JSON.stringify([{ version: '2', file: 'gone.msi' }, { version: '1', file: 'a.msi' }]));
    expect(service.list().map((r) => r.version)).toEqual(['1']);
  });

  it('refuses an unknown version', () => {
    expect(() => service.download('../../.env')).toThrow('does not exist');
  });
});
