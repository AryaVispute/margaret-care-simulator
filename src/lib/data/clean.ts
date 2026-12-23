/**
 * Replaces names, phone numbers, emails and addresses with [removed] before anything is saved.
 * It prefers to remove too much: in the middle of a sentence, any capitalised word that isn't
 * on the safe list goes. It is not perfect. Names typed in small letters can slip through.
 */
const REMOVED = "[removed]";

const list = (words: string) => new Set(words.trim().split(/\s+/));

/** Capitalised words that are fine anywhere. */
const SAFE = list(`
  margaret i i'm i'll i've i'd ok okay tv mr mrs ms miss dr
  monday tuesday wednesday thursday friday saturday sunday mondays tuesdays wednesdays thursdays fridays saturdays sundays
  january february march april may june july august september october november december
  christmas easter english australia australian god ai
`);

/** Words that often start a sentence, so "Hello Priya" keeps "Hello". */
const STARTERS = list(`
  a about after again ah all alright also am an and any are aren't as ask at because before but by bye can can't come could
  did didn't do does doesn't don't either even every excuse first for from get give go good goodbye great had has have haven't
  he he's hello here here's hey hi how how's if in is isn't it it's its just let let's like look lovely maybe morning my
  nice no not now of oh on once one or our perhaps please poor right see shall she she's should since so some sorry sure
  take tell thank thanks that that's the then there there's these they they're this those to today tonight try very was we
  we'll we're we've welcome well were what what's when where where's which while who who's why will with won't would wow
  yeah yep yes yesterday you you'll you're you've your
`);

/** Common first names that are not also everyday words. Removed in small letters too. */
const NAMES = list(`
  aaron abdul abigail adam aditi adrian agnes ahmed aisha alan albert alex alexander alice alison amanda amelia amina amit
  amy ananya andrea andrew angela anita anjali ankit ann anna anne anthony arjun arthur arya ashley ayesha barbara barry
  beatrice ben benjamin bernard beth betty beverley brenda brian bruce callum cameron carlos carmen carol caroline catherine
  cathy charles charlie charlotte cheryl chloe chris christine christopher claire colin connor craig cynthia daniel danielle
  darren dave david deborah debra deepak denise dennis derek diane divya donald donna doris dorothy doug douglas dylan ed
  eddie edith edward eileen elaine eleanor elizabeth ella ellen emily emma eric ethan ethel eva evelyn farah fatima fiona
  florence frances francis fred gary geoff george georgia gerald gita gladys glenn gordon graham greg gupta gwen hannah harold
  harry harpreet hassan hazel heidi helen henry hien hugh huong ian imran irene isaac isabella jackie jacob jake james jane
  janet janice jasmine jason jean jeff jennifer jenny jeremy jess jessica jill jim joan joanne joe joel john johnny jonathan
  jose joseph josh joshua joyce juan judith judy julia julian julie karen karim kate katherine kathleen kathy katie kavita
  keith kelly ken kenneth kevin khan kim kiran kumar kyle lachlan lakshmi laura lauren lee leanne leo leslie lewis liam linda
  lisa liz logan lorraine louise lucas lucy luke lynn maria marie marilyn marion marjorie martha martin mary matt matthew
  maureen maya megan mehmet melissa michael michelle mike ming mohamed mohammed monica muhammad nancy naomi natalie nathan neha
  neil nguyen nicholas nicole nikhil nina noah noel nora norma oliver olivia oscar pamela patel patricia patrick paul paula
  peggy peter phil philip phyllis pooja pradeep pramila priya rachel rahul raj rajesh ram ravi rebecca reza richard rita
  robert robin roger rohan ronald rosemary ross roy ruth ryan sally sam samantha samuel sandeep sandra sanjay santosh sarah
  scott sean shane sharma sharon shirley shreya simon singh sita sofia sophie stacey stephanie stephen steve steven stuart
  suman sunil sunita susan suzanne sylvia tanya teresa thelma theresa thomas thuy tim timothy tina todd tom tony tracey tran
  trevor trish vanessa vera vicki victor vijay vikram vincent virginia vivian walter wayne wei wendy william yusuf yvonne
  zachary zara zoe
`);

const NUMBER = String.raw`(?:\d+[a-z]?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\w+teen|(?:twen|thir|for|fif|six|seven|eigh|nine)ty(?:[ -]\w+)?)`;
const STREET = "(?:street|road|avenue|boulevard|crescent|parade|terrace|highway|lane|esplanade)";
const DIGIT = "(?:zero|oh|one|two|three|four|five|six|seven|eight|nine|double|triple)";

/** Each one is replaced whole. Order matters: longer patterns come first. */
const PATTERNS: RegExp[] = [
  // Emails, as typed and as spoken
  /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g,
  /\b[\w.]+(?:\s+dot\s+\w+)*\s+at\s+\w+\s+dot\s+\w+(?:\s+dot\s+\w+)?\b/gi,
  // Websites and social media names
  /\b(?:https?:\/\/|www\.)\S+/gi,
  /(?<!\w)@\w{2,}/g,
  // Street addresses. A suburb after them goes too, because it has a capital letter.
  new RegExp(
    String.raw`\b(?:(?:unit|flat|apartment|level)\s+\w+[,\s]+)?${NUMBER}\s+(?:[\w'’]+\s+){1,3}${STREET}\b`,
    "giu",
  ),
  /\b\d+[a-z]?(?:\/\d+)?\s+(?:\p{Lu}[\p{L}'’]+\s+){1,3}(?:St|Rd|Ave|Av|Cres|Ct|Court|Dr|Drive|Pl|Place|Cl|Close|Way|Tce|Pde|Hwy|Blvd|Grove|Circuit)\b\.?/gu,
  new RegExp(String.raw`\b(?!(?:the|this|that|a|an|my|your|our|their|his|her|down|up|across|on|in|of|main|busy|same)\s)[\p{L}'’]+\s+${STREET}\b`, "giu"),
  /\b(?:NSW|VIC|QLD|TAS|ACT|WA|SA|NT)\s+\d{4}\b/gi,
  // Phone and other long numbers, in digits or in words
  /(?:\+|\()?\d(?:[\s().-]*\d){6,}/g,
  new RegExp(String.raw`\b${DIGIT}(?:[\s,-]+${DIGIT}){5,}\b`, "gi"),
];

const WORD = /\p{L}[\p{L}\p{M}'’-]*/gu;
const base = (word: string) => word.toLowerCase().replace(/’/g, "'").replace(/'s$/, "");
const isSafe = (word: string) => SAFE.has(word.toLowerCase().replace(/’/g, "'")) || SAFE.has(base(word));
const isCapitalised = (word: string) => /^\p{Lu}/u.test(word) && /\p{Ll}/u.test(word);

function removeNames(text: string): string {
  return text.replace(WORD, (word, at: number) => {
    if (isSafe(word) || word === "removed") return word;
    const ending = word.match(/['’]s$/)?.[0] ?? "";
    const gone = REMOVED + ending;
    if (NAMES.has(base(word))) return gone;
    if (!isCapitalised(word)) return word;
    const before = text.slice(0, at);
    const startsSentence = /(?:^|[.!?…:"“([\n-])\s*$/.test(before) && !/\b(?:mr|mrs|ms|dr)\.\s*$/i.test(before);
    if (!startsSentence) return gone;
    // "Priya Sharma is here": the next word is capitalised too.
    const next = text.slice(at + word.length).match(/^\s+(\p{L}[\p{L}\p{M}'’-]*)/u)?.[1];
    const starter = word.toLowerCase().replace(/’/g, "'");
    return next && isCapitalised(next) && !isSafe(next) && !STARTERS.has(starter) ? gone : word;
  });
}

export function clean(text: string): string {
  let result = text;
  for (const pattern of PATTERNS) result = result.replace(pattern, REMOVED);
  // "My name is ..." and "Mrs ..." give a name away, even in small letters. (With the i flag,
  // \p{Lu} matches small letters too, so surnames are left for removeNames to find.)
  result = result
    .replace(/\b((?:my|her|his|their) name(?:['’]s| is)|call me|known as)\s+(?!(?:margaret|when|if|back|later|not|any)\b)[\p{L}'’-]+/giu, `$1 ${REMOVED}`)
    .replace(/\b((?:mr|mrs|ms|dr)\.?)\s+(?!margaret\b)[\p{L}'’-]+/giu, `$1 ${REMOVED}`);
  return removeNames(result)
    .replace(/\[removed\](?:[\s,]+(?:\[removed\]|\d{4}\b))+/g, REMOVED);
}
