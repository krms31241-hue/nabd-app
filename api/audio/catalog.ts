import type { ApiRequest, ApiResponse } from '../_lib/http';
import { handleAudioCatalog } from '../_lib/handlers';

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  await handleAudioCatalog(req, res);
}
