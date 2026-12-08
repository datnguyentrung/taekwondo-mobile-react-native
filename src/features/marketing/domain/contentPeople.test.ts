import { contentPeople } from './contentPeople';
it('keeps both user and chosen profile in the request', () => {
  expect(contentPeople('owner-user', 'chosen-owner-person', [{userId: 'participant-user', personId: 'chosen-person'}]))
    .toEqual({primaryUserId: 'owner-user', primaryPersonId: 'chosen-owner-person', contributors: [{userId: 'participant-user', personId: 'chosen-person'}]});
});
it('blocks incomplete, primary or duplicate contributor profiles', () => {
  expect(contentPeople('owner', '', [])).toBeNull();
  expect(contentPeople('owner', 'primary', [{userId: 'u', personId: ''}])).toBeNull();
  expect(contentPeople('owner', 'primary', [{userId: 'u', personId: 'primary'}])).toBeNull();
  expect(contentPeople('owner', 'primary', [{userId: 'u', personId: 'same'}, {userId: 'v', personId: 'same'}])).toBeNull();
});
it('permits different profiles on the same user account', () => {
  expect(contentPeople('u', 'p1', [{userId: 'u', personId: 'p2'}])?.contributors).toEqual([{userId: 'u', personId: 'p2'}]);
});
