import { limitContentTitle } from './contentTitle';
import { mapContentDtoToItem } from '../api/marketing.mapper';

it('accepts 200 characters and limits older API titles to 200', () => {
  expect(limitContentTitle('a'.repeat(200))).toHaveLength(200);
  expect(mapContentDtoToItem({ title: 'a'.repeat(255) }).title).toHaveLength(200);
});

it('does not split an emoji at the limit', () => {
  expect(limitContentTitle('a'.repeat(199) + '🥋')).toBe('a'.repeat(199));
  expect(limitContentTitle('a'.repeat(198) + '🥋')).toHaveLength(200);
});
