import { handleMediaUpload } from '../_lib/handlers';
import type { ApiRequest, ApiResponse } from '../_lib/http';

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req: ApiRequest, res: ApiResponse) {
  await handleMediaUpload(req, res);
}
