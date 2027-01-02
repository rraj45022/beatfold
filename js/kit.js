// Everything needed to post a finished reel: words for Instagram and YouTube, and songs that suit it.
// The words are filled in from the reel's own text, in the browser. Song tempos were looked up in public
// tempo databases in December 2026; songs without one had no reliable figure.
const up = s => { s = String(s || '').trim().replace(/[.\s]+$/, ''); return s && s[0].toUpperCase() + s.slice(1); };
const calm = s => { s = String(s || '').trim(); return s === s.toUpperCase() ? s.toLowerCase() : s; }; // SHOUTED TITLES read better in lower case
const list = s => String(s || '').split(/[,\n]/).map(x => calm(x)).filter(Boolean);
const and = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;

export const themes = {
  newyear: { name: 'New Year', tags: ['newyear', 'yearinreview', 'recap', 'photodump', 'reels'], find: 'new year recap', songs: [
    ['Firework', 'Katy Perry', 124], ['Time of Our Lives', 'Pitbull, Ne-Yo', 124], ['Superfriend', 'SOFY', 0, 'Used in a 2026 recap trend'], ['Badtameez Dil', 'Benny Dayal, Shefali Alvares', 106, 'Hindi'], ['Happy New Year', 'ABBA', 0], ["New Year's Day", 'Taylor Swift', 0]] },
  birthday: { name: 'Birthday', tags: ['birthday', 'birthdayreel', 'anotheryear', 'memories', 'reels'], find: 'birthday', songs: [
    ['Birthday', 'Katy Perry', 0], ['Happy Birthday', 'Stevie Wonder', 0], ['Time of Our Lives', 'Pitbull, Ne-Yo', 124], ['Baar Baar Din Yeh Aaye', 'Mohammed Rafi', 0, 'Hindi'], ['Badtameez Dil', 'Benny Dayal, Shefali Alvares', 106, 'Hindi']] },
  recap: { name: 'Recap', tags: ['recap', 'photodump', 'memories', 'throwback', 'reels'], find: 'recap montage', songs: [
    ['The Nights', 'Avicii', 126], ['Wake Me Up', 'Avicii', 124], ['Good Life', 'OneRepublic', 95], ['Ilahi', 'Arijit Singh, Pritam', 132, 'Hindi'], ['Superfriend', 'SOFY', 0, 'Used in a 2026 recap trend']] },
  travel: { name: 'Travel', tags: ['travel', 'travelreels', 'wanderlust', 'traveldiaries', 'reels'], find: 'travel', songs: [
    ['On Top of the World', 'Imagine Dragons', 100], ['Good Life', 'OneRepublic', 95], ['The Nights', 'Avicii', 126], ['Ilahi', 'Arijit Singh, Pritam', 132, 'Hindi'], ['Kabira', 'Tochi Raina, Rekha Bhardwaj', 84, 'Hindi']] },
  memories: { name: 'Friends and family', tags: ['memories', 'family', 'friends', 'littlethings', 'reels'], find: 'friends and family memories', songs: [
    ['Memories', 'Maroon 5', 91], ['Good Life', 'OneRepublic', 95], ['Photograph', 'Ed Sheeran', 108], ['Kabira', 'Tochi Raina, Rekha Bhardwaj', 84, 'Hindi'], ['Love You Zindagi', 'Jasleen Royal, Amit Trivedi', 0, 'Hindi']] },
  love: { name: 'Love and weddings', tags: ['love', 'couple', 'wedding', 'together', 'reels'], find: 'couple and wedding', songs: [
    ['Photograph', 'Ed Sheeran', 108], ['Perfect', 'Ed Sheeran', 0], ['A Thousand Years', 'Christina Perri', 0], ['Raabta', 'Arijit Singh', 0, 'Hindi'], ['Tum Hi Ho', 'Arijit Singh', 0, 'Hindi']] },
  gym: { name: 'Gym and sport', tags: ['gym', 'fitness', 'workout', 'gymmotivation', 'reels'], find: 'gym workout', songs: [
    ['Believer', 'Imagine Dragons', 125], ["Can't Hold Us", 'Macklemore & Ryan Lewis', 146], ['Eye of the Tiger', 'Survivor', 109], ['Stronger', 'Kanye West', 104], ['Zinda', 'Siddharth Mahadevan', 105, 'Hindi']] },
  shop: { name: 'Shop and launch', tags: ['smallbusiness', 'newdrop', 'shoplocal', 'sale', 'reels'], find: 'product launch', songs: [
    ['Shut Up and Dance', 'WALK THE MOON', 128], ['Uptown Funk', 'Mark Ronson, Bruno Mars', 115], ['Timber', 'Pitbull, Kesha', 130], ['Firework', 'Katy Perry', 124], ['Kar Gayi Chull', 'Badshah, Neha Kakkar', 0, 'Hindi']] }
};
const home = { tripfilm: 'travel', redthread: 'love', lanterns: 'love', inkbloom: 'love', papercut: 'travel', headliner: 'recap', ribbon: 'shop', fulldeck: 'memories', flythrough: 'recap', moments: 'memories', knockout: 'gym', postcard: 'travel', bigdrop: 'shop' };
export const themeOf = (id, f) => id === 'yearroll' ? /^\s*(19|20)\d\d\s*$/.test(f.to) ? 'newyear' : 'birthday' : home[id];

// Three ways to say it. Each is [hook, second line, question].
const lines = {
  newyear: f => [[`${f.from} in ${f.secs} seconds.`, `${up(f.line || 'Every photo has a story')}.`, `One word for your ${f.from}?`], [`Goodbye ${f.from}. Hello ${f.to}.`, 'Kept the good bits. Left the rest.', `What are you taking into ${f.to}?`], [`Everything ${f.from} gave me, before it goes.`, `${up(f.end || `See you in ${f.to}`)}.`, 'Tag someone who was in it.']],
  birthday: f => [[f.age ? `${f.from} was good. ${f.to} is next.` : 'Another year older. Zero regrets.', `${up(f.line || 'Another year, a lot of photos')}.`, 'Leave a birthday wish below.'], [f.age ? `Level ${f.to} unlocked.` : 'New age, same people.', 'Thank you to everyone in these photos.', 'Which one is your favourite?'], [`A whole year in ${f.secs} seconds.`, f.age ? `Here is to ${f.to}.` : 'Here is to the next one.', 'Tag the birthday crew.']],
  recap: f => [[`${up(f.title || 'All of it')}, in ${f.secs} seconds.`, f.notes.length ? `${up(and(f.notes.slice(0, 3)))}.` : 'Every photo is a whole day.', 'Which moment would you go back to?'], [f.id === 'flythrough' ? 'Watch the walls.' : 'Do not blink.', 'Every single one of these really happened.', 'How many could you name?'], ['The camera roll finally did something useful.', `${up(f.end || 'One more time')}.`, 'Tag someone who was there.']],
  travel: f => [[`${up(f.title || 'Out of office')}.`, f.notes.length ? `${up(and(f.notes.slice(0, 3)))}.` : 'Went slowly. Saw more.', 'Where should we go next?'], ['Save this for your next trip.', `${up(f.title || 'Worth every kilometre')}.`, 'Which stop would you pick?'], [`${up(f.end || 'Take me back')}.`, 'The photos do not do it justice, but I tried.', 'Who are you taking with you?']],
  memories: f => [[`${up(f.title || 'All the little things')}.`, f.notes.length ? `${up(and(f.notes.slice(0, 3)))}.` : 'None of it felt big at the time.', 'Tag the people in yours.'], [f.id === 'moments' ? 'Wait for it to zoom out.' : 'Watch till the end.', f.id === 'moments' ? 'Small moments, one big picture.' : 'The small moments were the big ones.', 'Which small moment do you miss?'], ['Nobody told us these were the good days.', `${up(f.title || 'Glad we took photos')}.`, 'Send this to someone who was there.']],
  love: f => [[`${up(f.title || 'You and me')}.`, 'All my favourite photos have you in them.', 'Tag your person.'], [`Us, in ${f.secs} seconds.`, `${up(f.end || 'And plenty more to come')}.`, 'How long have you two been together?'], ['Wait for the last one.', `${up(f.title || 'Still my favourite story')}.`, 'Send this to them.']],
  gym: f => [[`${up(f.title || 'No days off')}.`, f.notes.length ? `${f.notes.map(up).join('. ')}.` : 'Show up. Do it again.', 'What are you training today?'], ['Nobody sees this part.', `${up(f.end || 'Start today')}.`, 'Tag your training partner.'], ['Save this for the day you want to skip.', `${up(f.title || 'Keep going')}.`, 'How many days this week?']],
  shop: f => [[`${up([f.title, f.offer].filter(Boolean).join(': ') || 'It is here')}.`, f.notes.length ? `${up(and(f.notes.slice(0, 3)))}.` : 'Made with care, gone quickly.', `${up(f.end || 'Send us a message to order')}.`], ['You are seeing this first.', `${up(f.title || 'Our newest drop')}${f.offer ? `, ${f.offer}` : ''}.`, 'Comment "ME" and we will message you.'], ['Save this before it is gone.', `${up(f.offer || f.title || 'Limited stock')}.`, 'Which one are you picking?']]
};
const clip = (s, n) => s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…';

export function words(theme, id, text, secs, turn = 0, wide = false) { // a wide video is not a Short
  const handle = /^@?yourname$/i.test((text.handle || '').trim()) ? '' : (text.handle || '').trim(), T = themes[theme];
  const d = new Date(), Y = d.getFullYear() - (d.getMonth() < 6 ? 1 : 0), given = [text.from, text.to].map(x => String(x || '').trim()), isYear = given.every(x => /^\d{4}$/.test(x)), own = given.every(Boolean) && isYear === (theme === 'newyear'); // a year for New Year, an age for a birthday
  const f = { id, age: own, from: own ? given[0] : String(Y), to: own ? given[1] : String(Y + 1), line: calm(text.line), title: calm(text.title || text.head).replace(/\*/g, '') + (id === 'inkbloom' ? ' ____' : ''), offer: calm(text.offer).replace(/\boff\b/, 'off'), end: calm(text.end || text.cta).replace(/\*/g, ''), notes: list(text.notes || (text.lines || '').replace(/\*/g, '') || text.places || text.punch || text.info), secs: Math.round(secs) };
  const [hook, second, ask] = lines[theme](f)[turn % 3], year = /^\d{4}$/.test(f.from) && theme === 'newyear', tags = [...(year ? [`${f.from}recap`, `newyear${f.to}`] : []), ...T.tags].slice(0, 5); // Instagram allows five
  const tag = tags.map(t => `#${t}`), title = clip(`${hook.replace(/\.$/, '')} | ${T.name}`.replace(/[<>]/g, ''), 92) + (wide ? '' : ' #Shorts');
  return {
    instagram: `${hook}\n${second}\n\n${ask}${handle ? `\n\n${handle}` : ''}\n\n${tag.join(' ')}`,
    title, description: `${hook} ${second}\n${ask}${handle ? `\n\n${handle}` : ''}\n\n${[...(wide ? [] : ['#Shorts']), ...tag.filter(t => t !== '#reels').slice(0, wide ? 3 : 2)].join(' ')}`,
    tags: [...new Set([...tags.filter(t => t !== 'reels'), `${T.find} video`, ...(wide ? [] : [`${T.find} shorts`, 'shorts', 'vertical video']), 'photo montage'])].join(', ')
  };
}
// Closest tempo first. Half and double time count, because the beats still meet.
export function songsFor(theme, bpm) {
  const off = b => Math.min(...[.5, 1, 2].map(k => Math.abs(b * k / bpm - 1)));
  return themes[theme].songs.map(([name, by, b, note = '']) => ({ name, by, bpm: b, note, near: !!b && off(b) < .06, gap: b ? off(b) : 9, q: encodeURIComponent(`${name} ${by}`) })).sort((a, b) => a.gap - b.gap);
}
export const findMore = theme => encodeURIComponent(`best songs for ${themes[theme].find} reels ${new Date().getFullYear()}`);
