/* Word knowledge used to recognise reworded text: function words, a stemmer
   (so "reduces" and "reduction" count as one word) and groups of words that
   students commonly swap for one another when they paraphrase. */

export const STOP = new Set((
  "a an the and or but if of to in on at for with by from as is are was were be been being am this that these those " +
  "it its they them their theirs there here which who whom whose what when where how why not no nor so than then too " +
  "very can could will would shall should may might must just now also into onto about over under more most other some " +
  "such only own same s t don do does did done has have had having he she his her him we us our you your i me my " +
  "each every any all both either neither much many few several while whereas because since although though however " +
  "therefore thus hence moreover furthermore through during between among within without against per via up down out off " +
  "again once ever even still yet quite rather one ones upon towards toward across"
).split(" "));

/* Porter stemmer, after folding British and American spelling together. */
const C = "[^aeiou][^aeiouy]*", V = "[aeiouy][aeiou]*";
const M_GT0 = new RegExp(`^(${C})?${V}${C}`);
const M_EQ1 = new RegExp(`^(${C})?${V}${C}(${V})?$`);
const M_GT1 = new RegExp(`^(${C})?${V}${C}${V}${C}`);
const HAS_V = new RegExp(`^(${C})?[aeiouy]`);
const CVC = new RegExp(`^${C}[aeiouy][^aeiouwxy]$`);
const STEP2 = { ational: "ate", tional: "tion", enci: "ence", anci: "ance", izer: "ize", bli: "ble", alli: "al", entli: "ent",
  eli: "e", ousli: "ous", ization: "ize", ation: "ate", ator: "ate", alism: "al", iveness: "ive", fulness: "ful",
  ousness: "ous", aliti: "al", iviti: "ive", biliti: "ble", logi: "log" };
const STEP3 = { icate: "ic", ative: "", alize: "al", iciti: "ic", ical: "ic", ful: "", ness: "" };
const RE2 = /^(.+?)(ational|tional|enci|anci|izer|bli|alli|entli|eli|ousli|ization|ation|ator|alism|iveness|fulness|ousness|aliti|iviti|biliti|logi)$/;
const RE3 = /^(.+?)(icate|ative|alize|iciti|ical|ful|ness)$/;
const RE4 = /^(.+?)(al|ance|ence|er|ic|able|ible|ant|ement|ment|ent|ou|ism|ate|iti|ous|ive|ize)$/;

const IRREGULAR = {
  children: "child", people: "person", women: "woman", men: "man", grew: "grow", grown: "grow", rose: "rise", risen: "rise",
  fell: "fall", fallen: "fall", led: "lead", found: "find", shown: "show", known: "know", knew: "know", made: "make",
  took: "take", taken: "take", gave: "give", given: "give", became: "become", began: "begin", begun: "begin", brought: "bring",
  thought: "think", taught: "teach", built: "build", kept: "keep", held: "hold", lost: "lose", meant: "mean", spent: "spend",
  chose: "choose", chosen: "choose", wrote: "write", written: "write", went: "go", gone: "go", better: "good", best: "good",
  worse: "bad", worst: "bad", saw: "see", seen: "see", said: "say", drove: "drive", driven: "drive", lives: "life",
};

const cache = new Map();
export function stem(word) {
  const hit = cache.get(word);
  if (hit !== undefined) return hit;
  let w = IRREGULAR[word] || word;
  if (w.length > 3 && /^[a-z]+$/.test(w)) w = porter(
    w.replace(/our(?=$|s$|ed$|ing$|al$|hood|able)/, "or")
     .replace(/is(e|es|ed|ing|ation|ations|er|ers)$/, (m, s, i) => (i >= 4 ? `iz${s}` : m))
     .replace(/yse(d|s)?$/, "yze$1")
  );
  cache.set(word, w);
  return w;
}

function porter(w) {
  let m;
  const y0 = w[0] === "y";
  if (y0) w = `Y${w.slice(1)}`;
  if (/(ss|i)es$/.test(w)) w = w.slice(0, -2);
  else if (/[^s]s$/.test(w)) w = w.slice(0, -1);
  if ((m = /^(.+?)eed$/.exec(w))) { if (M_GT0.test(m[1])) w = w.slice(0, -1); }
  else if ((m = /^(.+?)(ed|ing)$/.exec(w)) && HAS_V.test(m[1])) {
    w = m[1];
    if (/(at|bl|iz)$/.test(w)) w += "e";
    else if (/([^aeiouylsz])\1$/.test(w)) w = w.slice(0, -1);
    else if (M_EQ1.test(w) && CVC.test(w)) w += "e";
  }
  if ((m = /^(.+?)y$/.exec(w)) && HAS_V.test(m[1])) w = `${m[1]}i`;
  if ((m = RE2.exec(w)) && M_GT0.test(m[1])) w = m[1] + STEP2[m[2]];
  if ((m = RE3.exec(w)) && M_GT0.test(m[1])) w = m[1] + STEP3[m[2]];
  if ((m = RE4.exec(w))) { if (M_GT1.test(m[1])) w = m[1]; }
  else if ((m = /^(.+?)(s|t)ion$/.exec(w)) && M_GT1.test(m[1] + m[2])) w = m[1] + m[2];
  if ((m = /^(.+?)e$/.exec(w)) && (M_GT1.test(m[1]) || (M_EQ1.test(m[1]) && !CVC.test(m[1])))) w = m[1];
  if (/ll$/.test(w) && M_GT1.test(w)) w = w.slice(0, -1);
  return y0 ? `y${w.slice(1)}` : w;
}

/* One line per meaning. A word may sit in several groups. */
const GROUPS = `
reduce decrease lower lessen diminish decline drop fall cut minimise shrink reduction
increase rise grow raise climb expand boost escalate growth gain surge
improve enhance better strengthen upgrade boost ameliorate benefit
worsen deteriorate degrade aggravate exacerbate
encourage promote support foster stimulate motivate boost facilitate
discourage deter prevent hinder impede inhibit
prevent stop avoid block halt
cause produce create generate trigger lead result bring induce provoke
affect influence impact shape alter
effect impact consequence result outcome influence implication
change alter modify shift transform adjust vary
important significant crucial critical vital essential key major central fundamental necessary
significant considerable substantial large major great marked notable
big large huge great vast enormous massive sizeable
small little minor slight limited tiny
show demonstrate indicate reveal suggest illustrate prove display find confirm
argue claim contend assert maintain state suggest propose
state say report mention note remark declare explain
believe think consider feel view regard
research study investigation inquiry evidence literature
researcher scholar scientist academic author expert
examine investigate analyse explore study assess evaluate inspect
assess evaluate measure judge appraise gauge
use utilise employ apply adopt
help assist aid support enable facilitate
allow permit enable let
need require demand necessitate
require demand need
obtain gain acquire get receive attain
give provide offer supply deliver grant
provision supply delivery availability
start begin commence initiate launch
end finish conclude stop cease terminate
keep maintain retain preserve sustain
protect safeguard defend preserve conserve shield
choose select pick opt prefer
make create produce build construct develop
develop create build evolve establish
problem issue challenge difficulty concern trouble obstacle
solution answer remedy resolution response
solve resolve address tackle fix
advantage benefit strength merit upside
disadvantage drawback weakness downside limitation
reason cause factor explanation
way method approach manner means technique strategy
method approach technique procedure strategy
goal aim objective purpose target
part component element portion section aspect
area region zone district location place neighbourhood suburb
neighbourhood suburb community district locality
city town metropolis urban municipal
urban city metropolitan
rural countryside country regional
dense crowded packed congested populated
person individual human resident citizen inhabitant
resident inhabitant citizen dweller occupant
live reside dwell inhabit
child kid youngster youth
young youthful juvenile adolescent
old elderly aged older senior
student learner pupil undergraduate
teacher instructor educator lecturer tutor
school college institution
learn study acquire master
education schooling teaching learning instruction
knowledge understanding awareness
skill ability competence capability proficiency
ability capacity capability
work job employment labour occupation
worker employee staff labourer
employer company firm business organisation
company firm business corporation enterprise organisation
money funds finance capital income
funding finance investment money budget
cost expense price expenditure spending
expensive costly pricey dear
cheap inexpensive affordable economical
rich wealthy affluent prosperous
poor disadvantaged impoverished deprived needy
poverty deprivation hardship
economy economic financial
country nation state
government state authority administration council
policy regulation rule legislation strategy
law legislation regulation rule
society community public
social societal communal
public community civic
health wellbeing wellness
wellbeing welfare wellness health
healthy fit well
illness disease sickness ailment condition disorder
stress anxiety pressure tension strain
pressure strain burden stress
exercise activity workout movement
physical bodily
mental psychological emotional cognitive
food meal nutrition diet
environment surroundings nature setting
environmental ecological green
natural organic
pollution contamination pollutant emission smog
pollutant contaminant toxin emission
climate weather
temperature heat warmth
hot warm heated
warm heat hot
heatwave heat hot
air atmosphere
absorb soak capture remove filter
tree plant vegetation forest canopy greenery
park parkland garden green reserve
space area land
open public accessible
access entry availability reach
technology tech digital
digital electronic online virtual
internet web online
computer machine device
device gadget tool instrument
tool instrument device resource
information data detail fact
data information evidence statistics
communication interaction contact
communicate interact converse talk speak
speak talk converse
language speech tongue
write compose
read peruse
idea concept notion thought
opinion view perspective belief attitude stance
view perspective opinion outlook
theory hypothesis model
example instance illustration case
difference distinction contrast gap disparity
different diverse various distinct varied
similar alike comparable equivalent
same identical equal
equal fair equitable
fair just equitable
unequal uneven unfair unjust inequitable
inequality disparity inequity gap
common widespread frequent prevalent usual typical
typical usual normal ordinary common
usually typically generally normally commonly often
often frequently regularly commonly
rare uncommon scarce infrequent
quick fast rapid swift speedy
fast rapid quick
rapidly quickly fast swiftly
slow gradual sluggish
gradually slowly steadily
recent new current modern contemporary latest
modern contemporary current
old traditional historic ancient
past previous former earlier
future upcoming
long lengthy extended prolonged
short brief
high elevated tall
low reduced
strong powerful robust intense
weak fragile feeble
good positive beneficial favourable
bad negative harmful poor adverse
harmful damaging detrimental adverse dangerous
damage harm hurt injure impair destroy
danger risk threat hazard
risk danger hazard threat
dangerous risky hazardous unsafe
safe secure
easy simple straightforward effortless
difficult hard challenging tough complex
complex complicated intricate
clear obvious evident apparent plain
hide conceal mask
include contain comprise involve incorporate
involve include entail
consist comprise contain
connect link relate associate join
connection link relationship association correlation
relationship connection link association
compare contrast
separate divide split
combine merge integrate unite mix
share distribute divide
distribution spread allocation
spread extend disperse
reach attain achieve
achieve accomplish attain reach fulfil
succeed achieve thrive flourish
success achievement accomplishment
fail collapse
failure collapse breakdown
try attempt seek strive
buy purchase acquire
sell market trade
customer consumer client buyer shopper
consumer customer buyer
product good item commodity
consume eat use
waste rubbish garbage trash refuse
energy power electricity
fuel petrol gas
car vehicle automobile
transport transportation travel transit
travel journey trip commute
road street
house home dwelling residence housing
building structure construction
crime offence
war conflict battle
argue dispute debate
debate discussion argument dispute
discuss debate consider
agree concur accept
disagree oppose object dispute
oppose resist reject
reject refuse deny dismiss
accept acknowledge admit recognise
recognise acknowledge identify realise appreciate
identify recognise detect determine pinpoint
understand comprehend grasp
remember recall recollect
expect anticipate predict forecast
predict forecast project foresee
ensure guarantee secure
control manage regulate govern
manage handle control run
lead guide direct
plan design scheme project
planner designer
decide determine resolve
decision choice determination
replace substitute exchange
remove eliminate eradicate erase
eliminate remove eradicate
face confront encounter experience
experience undergo encounter
suffer endure undergo
remain stay continue persist
continue persist proceed carry
happen occur arise
appear seem emerge
become turn grow
enough sufficient adequate
lack shortage absence scarcity deficiency
shortage scarcity lack
extra additional further
additional extra further more
total entire whole complete
completely entirely totally fully wholly
main primary principal chief major key
mainly primarily chiefly mostly largely
specific particular certain
particularly especially notably specifically
approximately roughly around about nearly
almost nearly virtually
possible feasible potential likely
likely probable
opportunity chance possibility
amount quantity volume level
number quantity figure
level degree extent rate
rate speed pace
group team set
role function part
play perform serve
value worth importance
quality standard calibre
standard norm benchmark
interest attention curiosity
attention focus concentration
focus concentrate centre
emphasise stress highlight underline
describe depict portray outline
define describe characterise
family household relative
friend peer companion
peer classmate colleague
parent mother father guardian
gender sex
female woman
male man
world globe planet earth
global worldwide international
international global foreign
local regional neighbourhood
population people inhabitants
culture tradition custom
cultural traditional
immigrant migrant newcomer
media press
worldwide global
sleep rest slumber
tired exhausted fatigued weary
happy content satisfied pleased
satisfaction contentment happiness
sad unhappy depressed
depression sadness
lonely isolated alone
isolation loneliness
confidence assurance
confident assured certain
performance achievement result
grade mark score
exam test assessment examination
memory recall retention
pay spend
invest spend fund
priority importance
infrastructure facility amenity
facility amenity service
phenomenon occurrence event
measure action step
decoration ornament luxury
aesthetic beautiful attractive visual
outweigh exceed surpass
exceed surpass outstrip
water moisture
sea ocean marine
animal creature wildlife
species organism
survive endure persist
extinct lost
threaten endanger jeopardise
medicine drug medication treatment
treatment therapy remedy care
patient sufferer
doctor physician clinician
hospital clinic
`.trim().split("\n").map((l) => l.trim().split(/\s+/));

const senses = new Map();
GROUPS.forEach((g, id) => g.forEach((w) => {
  const s = stem(w);
  if (!senses.has(s)) senses.set(s, new Set());
  senses.get(s).add(id);
}));
export const senseIds = (st) => senses.get(st);
export function related(a, b) {
  const x = senses.get(a), y = senses.get(b);
  if (!x || !y) return false;
  for (const id of x) if (y.has(id)) return true;
  return false;
}
