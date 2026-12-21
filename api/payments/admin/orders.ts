import { handleAdminOrders } from '../../_lib/handlers';
import type { ApiRequest, ApiResponse } from '../../_lib/http';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  await handleAdminOrders(req, res);
}
