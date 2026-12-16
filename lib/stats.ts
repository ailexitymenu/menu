import 'server-only';
import { get } from './db';
import { startOfDayIST } from './format';
import type { ScanStats } from './types';

/** "Last 7 days" is today plus the six days before it, in Indian time. */
export const getScanStats = (restaurantId: string): ScanStats =>
  get<ScanStats>(
    `select count(*) as total,
            count(*) filter (where scanned_at >= :week) as week,
            count(*) filter (where scanned_at >= :today) as today
     from scans where restaurant_id = :restaurantId`,
    { restaurantId, today: startOfDayIST(), week: startOfDayIST(6) },
  ) ?? { today: 0, week: 0, total: 0 };
