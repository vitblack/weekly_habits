import { section } from '../section';

/** A family's parents: the invitation link, joining and leaving. */
export const parents = section({
  ro: {
    title: 'Părinți',
    inviteTitle: 'Invită al doilea părinte',
    inviteBody:
      'Veți vedea și gestiona împreună deprinderile copiilor. Deprinderile tale rămân doar ale tale.',
    createLink: 'Creează linkul de invitație',
    linkTitle: 'Trimite linkul celuilalt părinte',
    linkBody:
      'Merge o singură dată, timp de 3 zile. Cine îl deschide poate vedea și schimba tot ce ține de copii, așa că trimite-l doar celuilalt părinte.',
    linkReplaces: 'Dacă faci alt link, acesta nu va mai funcționa.',
    link: 'Linkul de invitație',
    copy: 'Copiază',
    copied: 'Copiat',
    share: 'Trimite',
    shareText: 'Invitație în familia noastră din Deprinderi',
    leave: 'Ieși din familie',
    leaveTitle: 'Ieși din familie?',
    leaveConfirm: 'Ieși',
    leaveBody: (other: string) =>
      `Copiii și deprinderile lor rămân la ${other}. Tu îți păstrezi contul și deprinderile proprii.`,
    remove: (name: string) => `Scoate din familie: ${name}`,
    removeTitle: 'Scoți părintele din familie?',
    removeBody: (name: string) =>
      `${name} nu va mai vedea copiii și deprinderile lor. Își păstrează contul și deprinderile proprii.`,
    removeCode:
      'Dacă știe codul familiei și PIN-urile copiilor, schimbă-le după aceea din această pagină.',
    removeConfirm: 'Scoate',
    joinTitle: (name: string) => `Invitație de la ${name}`,
    joinBody: (family: string) =>
      `Intri ca părinte în „${family}”. Veți vedea și gestiona împreună deprinderile copiilor.`,
    newAccount: 'Creează un cont',
    haveAccount: 'Am deja cont',
    signedInAs: (name: string) => `Contul conectat: ${name}`,
    accept: 'Acceptă invitația',
    otherAccount: 'Folosește alt cont',
    replacesEmpty: 'Familia ta de acum nu are copii și va fi înlocuită de aceasta.',
    alreadyHere: 'Faci deja parte din această familie. Trimite linkul celuilalt părinte.',
    hasFamily:
      'Contul acesta are deja o altă familie, deci nu poate intra și în aceasta. Folosește alt cont.',
    childSignedIn: 'Invitația e pentru un părinte, dar pe acest dispozitiv e conectat un copil.',
    joined: (family: string) => `Acum faci parte din „${family}”.`,
    invalidTitle: 'Invitația nu mai e valabilă',
    invalid: 'Linkul a expirat, a fost deja folosit sau a fost înlocuit cu altul. Cere unul nou.',
    registerFirst: 'Mai întâi contul tău, apoi accepți invitația.',
    sharedHabit: (name: string) => `Comună cu ${name}. Se schimbă doar din contul respectiv.`,
  },
  en: {
    title: 'Parents',
    inviteTitle: 'Invite the other parent',
    inviteBody:
      "You will see and manage the children's habits together. Your own habits stay only yours.",
    createLink: 'Create an invitation link',
    linkTitle: 'Send the link to the other parent',
    linkBody:
      'It works once, for 3 days. Whoever opens it can see and change everything about the children, so send it only to the other parent.',
    linkReplaces: 'If you create another link, this one will stop working.',
    link: 'Invitation link',
    copy: 'Copy',
    copied: 'Copied',
    share: 'Send',
    shareText: 'An invitation to our family in Deprinderi',
    leave: 'Leave the family',
    leaveTitle: 'Leave the family?',
    leaveConfirm: 'Leave',
    leaveBody: (other: string) =>
      `The children and their habits stay with ${other}. You keep your account and your own habits.`,
    remove: (name: string) => `Remove from the family: ${name}`,
    removeTitle: 'Remove this parent from the family?',
    removeBody: (name: string) =>
      `${name} will no longer see the children and their habits, but keeps their account and their own habits.`,
    removeCode:
      "If they know the family code and the children's PINs, change those afterwards on this page.",
    removeConfirm: 'Remove',
    joinTitle: (name: string) => `An invitation from ${name}`,
    joinBody: (family: string) =>
      `You will join “${family}” as a parent. You will see and manage the children's habits together.`,
    newAccount: 'Create an account',
    haveAccount: 'I already have an account',
    signedInAs: (name: string) => `Signed in: ${name}`,
    accept: 'Accept the invitation',
    otherAccount: 'Use another account',
    replacesEmpty: 'Your current family has no children, and this one will replace it.',
    alreadyHere: 'You are already in this family. Send the link to the other parent.',
    hasFamily:
      'This account already has another family, so it cannot join this one. Use another account.',
    childSignedIn: 'The invitation is for a parent, but a child is signed in on this device.',
    joined: (family: string) => `You are now part of “${family}”.`,
    invalidTitle: 'This invitation no longer works',
    invalid: 'The link has expired, was already used or was replaced. Ask for a new one.',
    registerFirst: 'Your account first, then you accept the invitation.',
    sharedHabit: (name: string) => `Shared with ${name}. Only their account can change it.`,
  },
});
