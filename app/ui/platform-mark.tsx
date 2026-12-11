'use client';

import BrandLogo from '../brand-logo';
import type { Platform } from '../../lib/crm-types';

export default function PlatformMark({ platform, small = false }: { platform: Platform; small?: boolean }) { return <BrandLogo brand={platform} small={small} decorative />; }
