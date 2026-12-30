import { Injectable, NotFoundException, StreamableFile } from '@nestjs/common';
import { createReadStream, existsSync, readFileSync } from 'fs';
import { basename, join, resolve } from 'path';

export interface ConnectorRelease {
  version: string;
  released_at: string;
  file: string;
  size: number;
  sha256: string;
  notes: string;
}

/**
 * Installers are files in one folder with a releases.json list beside them,
 * written by connector/build-installer.ps1. The newest release is first.
 */
@Injectable()
export class ConnectorReleasesService {
  private folder() {
    return resolve(process.env.CONNECTOR_RELEASES_DIR || join(process.cwd(), 'releases', 'connector'));
  }

  list(): ConnectorRelease[] {
    const folder = this.folder();
    const manifest = join(folder, 'releases.json');
    if (!existsSync(manifest)) return [];
    const releases = JSON.parse(readFileSync(manifest, 'utf8')) as ConnectorRelease[];
    // Only list what can really be downloaded.
    return releases.filter((r) => existsSync(join(folder, basename(r.file))));
  }

  /** The version is only used to look up the list, never to build a path. */
  download(version: string): StreamableFile {
    const release = this.list().find((r) => r.version === version);
    if (!release) throw new NotFoundException('That connector version does not exist.');
    const file = basename(release.file);
    return new StreamableFile(createReadStream(join(this.folder(), file)), {
      type: 'application/x-msi',
      disposition: `attachment; filename="${file}"`,
      length: release.size,
    });
  }
}
