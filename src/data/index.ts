import rawSiteConfig from './siteConfig.json';
import rawResorts from './resorts.json';
import rawChecklist from './checklist.json';
import rawTrails from './trails.json';
import type { ChecklistConfig, Resort, SiteConfig, TrailDataset } from '../types/ski';

export const SITE_CONFIG: SiteConfig = rawSiteConfig as SiteConfig;
export const RESORTS: Resort[] = rawResorts as Resort[];
export const CHECKLIST_CONFIG: ChecklistConfig = rawChecklist as ChecklistConfig;
export const TRAILS_DATA: TrailDataset = rawTrails as unknown as TrailDataset;
