/* Labelled sentences used by the tests. Each is checked against all READINGS. */
export const READINGS = [
  { name: "Chen (2021)", text: "Access to parks reduces stress and encourages physical activity among people living in dense neighbourhoods. Urban planners have long recognised the value of open space, though funding pressures often push it down the priority list. Provision remains uneven between wealthy and poorer districts. Residents who live within ten minutes of a park report higher levels of life satisfaction than those who do not." },
  { name: "Okonkwo (2020)", text: "Trees in urban areas absorb pollutants and lower ambient temperatures during heatwaves. Cities are warming faster than surrounding rural regions, a phenomenon known as the urban heat island effect. Canopy cover is therefore a public health measure as much as an aesthetic one. Hospital admissions rise sharply during prolonged periods of extreme heat, particularly among the elderly." },
  { name: "Rahman (2019)", text: "Social media has transformed the way young people communicate with one another. Several studies have found that heavy use of these platforms is associated with poor sleep and increased anxiety. However, online communities can also provide valuable support for teenagers who feel isolated at school. Parents often underestimate the amount of time their children spend online." },
  { name: "Silva (2022)", text: "International students face a number of challenges when they begin studying in a second language. Many struggle to participate in seminars because they lack confidence in their spoken English. Universities should provide ongoing language support throughout the degree rather than only during the first semester. Students who form friendships with local classmates tend to achieve higher grades." },
];

/* a few words swapped, or the order moved, with the original sentence still showing through */
export const TOO_CLOSE = [
  "Access to green spaces lowers stress and promotes physical exercise among residents living in crowded neighbourhoods.",
  "City planners have long understood the importance of open space, although funding pressures frequently push it down the priority list.",
  "The provision is still unequal between rich and poor areas.",
  "People who live within ten minutes of a park report greater life satisfaction than people who do not.",
  "Plants in cities absorb pollution and reduce ambient temperatures in heatwaves.",
  "Urban areas are heating up more quickly than the surrounding countryside, which is known as the urban heat island effect.",
  "Tree cover is thus a public health measure as well as an aesthetic one.",
  "Admissions to hospital increase sharply in long periods of extreme heat, especially among older people.",
  "Social media has changed how young people communicate with each other.",
  "A number of studies have shown that heavy use of these platforms is linked to poor sleep and greater anxiety.",
  "However, online groups can also offer valuable help for teenagers who feel lonely at school.",
  "Parents frequently underestimate how much time their children spend on the internet.",
  "International students encounter many difficulties when they start studying in a second language.",
  "Many find it hard to take part in seminars because they lack confidence in spoken English.",
  "Universities ought to offer continuous language support during the whole degree, not only in the first semester.",
  "Students who make friends with local classmates usually get higher grades.",
  "In my opinion, this matters because stress is reduced and physical activity is encouraged by access to parks in dense neighbourhoods.",
  "Poor sleep and increased anxiety have been associated with heavy use of these platforms in several studies.",
];

/* real paraphrase, a new point on the same topic, or nothing to do with it */
export const FINE = [
  "Chen (2021) argues that living near greenery makes city life calmer and more active.",
  "In my view, councils should treat parkland as essential infrastructure rather than decoration.",
  "Urban green space plays a critical role in the wellbeing of city residents.",
  "Some planners argue that the cost of maintaining these spaces outweighs the benefit.",
  "Wealthier suburbs typically enjoy more tree cover than lower-income areas.",
  "One reason cities overheat is that concrete and asphalt store the sun's energy and release it at night.",
  "Okonkwo (2020) makes a case for treating shade as medicine: where there are leaves, fewer people fall ill in summer.",
  "Older people are especially vulnerable when summers become hotter, so councils need emergency plans.",
  "This essay will discuss the advantages and disadvantages of social media for teenagers.",
  "Rahman (2019) presents a mixed picture, in which screens harm rest but may give lonely adolescents a place to belong.",
  "Teenagers in my home country use social media mainly to share photos and arrange meetings.",
  "Schools could teach pupils how to manage their time on their phones.",
  "For Silva (2022), help with English should not disappear once new arrivals have settled in.",
  "Speaking in class was the hardest part of my first year at university.",
  "Many universities offer free English classes, but students are often too busy to attend.",
  "The cost of studying abroad has increased, which puts pressure on families.",
  "In conclusion, there are strong arguments on both sides and more research is needed.",
  "Public transport is a further example of a service that is unevenly shared.",
  "On the other hand, not everyone who lives near a park actually visits it.",
  "International students bring significant income to Australian universities.",
  "Young people today spend a lot of time online, and this worries many parents.",
  "The government should invest in public health and education.",
];

/* A second set on other topics, written after the engine to check it honestly. */
export const READINGS_2 = [
  { name: "Garcia (2018)", text: "Tourism is often promoted as an engine of economic growth in developing countries. Yet the profits frequently leak abroad to foreign hotel chains rather than reaching local communities. When visitor numbers exceed the capacity of a site, erosion and littering damage the very landscapes that attracted tourists in the first place. Small-scale ecotourism, by contrast, gives villagers a direct stake in protecting their natural heritage." },
  { name: "Lindqvist (2023)", text: "Generative artificial intelligence can produce fluent essays in a matter of seconds. Lecturers therefore worry that written assignments no longer reveal what a student actually knows. Some departments have responded by returning to handwritten examinations, while others ask students to submit drafts and reflect on their writing process. Banning the technology outright is unlikely to succeed because detection software produces too many false accusations." },
  { name: "Mbeki (2017)", text: "Adults who sleep fewer than six hours a night are more likely to develop heart disease. Sleep deprivation weakens the immune system and slows reaction times to a degree comparable with alcohol. Shift workers are at particular risk because their schedules conflict with the body's internal clock. Employers could reduce accidents by limiting consecutive night shifts and allowing short naps." },
];
export const TOO_CLOSE_2 = [
  "Tourism is frequently advertised as a driver of economic growth in poorer nations.",
  "However, the profits often flow overseas to international hotel chains instead of reaching local people.",
  "If the number of visitors is higher than the capacity of a site, erosion and rubbish harm the same landscapes that attracted the tourists originally.",
  "Small ecotourism projects, in contrast, give local villagers a direct interest in protecting their natural heritage.",
  "Generative AI is able to write fluent essays within a few seconds.",
  "Teachers are therefore concerned that written assignments no longer show what students really know.",
  "Some departments have reacted by going back to handwritten exams, whereas others require students to hand in drafts and reflect on how they wrote.",
  "It is unlikely that banning the technology completely will work, since detection software makes too many false accusations.",
  "Adults sleeping less than six hours per night have a higher chance of developing heart disease.",
  "A lack of sleep weakens the immune system and slows down reaction times to a level similar to alcohol.",
  "Shift workers face a particular risk since their timetables conflict with the internal clock of the body.",
  "Accidents could be reduced by employers if they limit consecutive night shifts and allow short naps.",
];
export const FINE_2 = [
  "Garcia (2018) is sceptical: in this account, much of what visitors spend never stays in the host country.",
  "Tourism employs many people in my country, especially in hotels and restaurants.",
  "Governments should limit the number of visitors to famous sites such as Machu Picchu.",
  "Local communities should have a voice when new hotels are planned.",
  "Lindqvist (2023) doubts that prohibition is realistic, given how often innocent writers are flagged.",
  "Artificial intelligence is changing education in many ways.",
  "Students can use artificial intelligence to check their grammar before they submit an essay.",
  "Written assignments help students to develop critical thinking.",
  "Lecturers have different opinions about whether students should be allowed to use this technology.",
  "According to Mbeki (2017), going without rest affects the body in ways that resemble being drunk.",
  "Sleep is important for students, particularly before examinations.",
  "Many adults in large cities work long hours and do not sleep enough.",
  "Employers have a responsibility to look after the health of their workers.",
  "Night shifts are common in hospitals, and nurses often complain about tiredness.",
  "There are three main reasons why ecotourism is growing.",
  "Heart disease is one of the leading causes of death in Australia.",
];
