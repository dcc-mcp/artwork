/** Never claim a reserved host chord, even when an old preference requested it. */
export function effectivePolicy(profile) {
  const {reserve, submitMode} = profile;
  if (reserve.includes('Enter') && reserve.includes('Ctrl+Enter')) throw Error('No free submit chord for ' + profile.id);
  if (submitMode === 'enter' && reserve.includes('Enter')) return {...profile, submitMode:'ctrlEnter'};
  if (submitMode === 'ctrlEnter' && reserve.includes('Ctrl+Enter')) return {...profile, submitMode:'enter'};
  return profile;
}
