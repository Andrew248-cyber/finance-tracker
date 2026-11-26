import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { err, ok, type Result } from '@/types/result';

/**
 * The ONLY module that touches the device's file system, share sheet and
 * file picker. Like the storage repository, it's a thin adapter: hooks call
 * these functions and never import the native modules themselves.
 *
 * Not unit tested (it's all native calls). The logic it moves around
 * (serialize/parse/CSV) is tested in src/services.
 */

/** Refuse to read huge files into memory. 10 MB is far beyond any real backup. */
const MAX_IMPORT_BYTES = 10 * 1024 * 1024;

const describe = (e: unknown) => (e instanceof Error ? e.message : String(e));

interface ShareOptions {
  fileName: string;
  contents: string;
  mimeType: string;
  /** iOS "Uniform Type Identifier", so the share sheet knows the file type. */
  uti: string;
  dialogTitle: string;
}

/** Writes text to a temporary file, then opens the system share sheet for it. */
export async function shareTextFile(options: ShareOptions): Promise<Result<void, string>> {
  try {
    if (!(await Sharing.isAvailableAsync())) {
      return err('Sharing is not available on this device.');
    }
    // The cache directory is for temporary files; the OS may clear it later.
    // That's fine: the user saves the real copy via the share sheet.
    const file = new File(Paths.cache, options.fileName);
    file.create({ overwrite: true });
    // write() is async: without `await`, the share sheet could open before
    // the contents are on disk and export an empty file.
    await file.write(options.contents);

    await Sharing.shareAsync(file.uri, {
      mimeType: options.mimeType,
      UTI: options.uti,
      dialogTitle: options.dialogTitle,
    });
    return ok(undefined);
  } catch (e) {
    return err(`Couldn't export the file: ${describe(e)}`);
  }
}

export interface PickedFile {
  name: string;
  text: string;
}

/**
 * Opens the system file picker for a JSON file and reads it as text.
 * Resolves ok(null) if the user cancels. That's not an error.
 */
export async function pickJsonFile(): Promise<Result<PickedFile | null, string>> {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'application/json',
      copyToCacheDirectory: true, // required so expo-file-system can read it immediately
      multiple: false,
    });
    if (result.canceled) return ok(null);

    const asset = result.assets[0];
    if (!asset) return ok(null);
    if (asset.size !== undefined && asset.size > MAX_IMPORT_BYTES) {
      return err('That file is too large to be a Finance Tracker backup.');
    }

    const text = await new File(asset.uri).text();
    return ok({ name: asset.name, text });
  } catch (e) {
    return err(`Couldn't open the file: ${describe(e)}`);
  }
}
