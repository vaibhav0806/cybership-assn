import type { ServiceLevel } from '../../../types/common.js';

export const UPS_SERVICE_CODES: Record<string, { name: string; level: ServiceLevel }> = {
  '01': { name: 'UPS Next Day Air', level: 'NEXT_DAY_AIR' },
  '02': { name: 'UPS 2nd Day Air', level: 'SECOND_DAY_AIR' },
  '03': { name: 'UPS Ground', level: 'GROUND' },
  '07': { name: 'UPS Worldwide Express', level: 'EXPRESS' },
  '08': { name: 'UPS Worldwide Expedited', level: 'EXPEDITED' },
  '11': { name: 'UPS Standard', level: 'STANDARD' },
  '12': { name: 'UPS 3 Day Select', level: 'THREE_DAY_SELECT' },
  '13': { name: 'UPS Next Day Air Saver', level: 'NEXT_DAY_AIR_SAVER' },
  '14': { name: 'UPS Next Day Air Early', level: 'NEXT_DAY_AIR_EARLY' },
  '54': { name: 'UPS Worldwide Express Plus', level: 'EXPRESS_PLUS' },
  '59': { name: 'UPS 2nd Day Air A.M.', level: 'SECOND_DAY_AIR_AM' },
  '65': { name: 'UPS Saver', level: 'SAVER' },
};

export const UPS_PACKAGING_TYPES = {
  CUSTOMER_SUPPLIED: '02',
  UPS_LETTER: '01',
  UPS_TUBE: '03',
  UPS_PAK: '04',
  UPS_EXPRESS_BOX: '21',
} as const;
