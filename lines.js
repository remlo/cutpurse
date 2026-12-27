'use strict';
// What people say as the thief goes by. Words and choosing only, no drawing.
//
// next(event, {ally, rival, part, district, said}) gives {who, text} or null.
// said is an array or a Set that the game keeps for one thief's life. Every
// line spoken is added to it, and nothing in it is ever spoken again.
// who is a job in small letters, or the name of someone the player has met.
//
// The street never tells what the ledger proves. No line may name the crook.
const Lines=(()=>{
 const events=['pass ally','pass rival','near theft','after theft','clutch','chase passes','second payment','ledger taken','arrest','released'];
 const districts=['rookery','market','bank','fish','abbey','customs'];
 const parts=['morning','midday','evening','night'];
 // Each group is an event, when it may be heard, and its lines. The middle can
 // name districts and parts of the day, ally:senn, rival:rusk, or ally for
 // anyone who has an ally. The word tomas marks lines about him.
 const book=[
  // Near a theft: plain street talk, so it also suits any quiet walk past.
  ['near theft','',`
   neighbor: She said what? To the priest?
   porter: And then the goose got in.
   neighbor: I’m not angry. I’m never angry.
   neighbor: Don’t look now. I said don’t look.
   washerwoman: She’ll have him. She’ll be sorry.
   old man: My knee says rain.
   porter: So I told him. Well, nearly.
   neighbor: Keep your voice down. He’s my cousin.
   neighbor: It was his idea. Then it wasn’t.
   porter: Left foot, right foot. That’s the trick.
   neighbor: Don’t tell her I told you.
   washerwoman: That child’s grown again. I can’t afford it.
   old man: I knew this street when it was mud.
   neighbor: Is that a hat, or a mistake?
   porter: You push. I’ll say when.
   neighbor: My sister’s back. With him. And the parrot.
   tinker: It’s not broken. It’s resting.
   old man: Slow down. The grave isn’t going anywhere.
   neighbor: What did the doctor say? And the other?
   washerwoman: He can dance. He can’t wash a plate.
   porter: Two more trips. Then two more after that.
   neighbor: I lent it. I didn’t give it.
   old man: Sunday already? Where does it go?
   child: When I’m big I’ll have a boat.
   neighbor: She reads, you know. Whole books.`],
  ['near theft','morning',`
   neighbor: You look terrible. Good morning.
   porter: Slept like a stone. Woke like one, too.
   washerwoman: Who took my good bucket this early?`],
  ['near theft','midday',`
   neighbor: Is it noon already? It can’t be.
   porter: I’ve been on my feet since dawn.
   neighbor: Eat something. You’re unbearable.`],
  ['near theft','evening',`
   neighbor: Lamps are lit. I should be home.
   porter: Go on without me. I’ll catch you up.
   neighbor: Smells of onions. That’s us, then.`],
  ['near theft','night',`
   neighbor: Walk in the middle of the street.
   porter: Was that you? Say that was you.
   old man: Can’t sleep. Never could, near the sea.`],

  ['near theft','rookery',`
   washerwoman: That’s my line. Hang yours elsewhere.
   washerwoman: Three shirts gone. Who steals wet shirts?
   cobbler: The roof leaks on the good bed.
   child: Nell gave me an apple. A whole one.
   old man: Four of us, and one pair of boots.
   tinker: Rent’s up. The stairs are still missing.
   child: I can count to ten. Twice.
   washerwoman: He proposed. I said, with what?`],
  ['near theft','rookery morning',`
   washerwoman: Up, all of you. The sheets won’t wait.
   child: Bread’s come. Run, before Peg gets there.
   tinker: Who was singing at four this morning?`],
  ['near theft','rookery midday',`
   child: Mother says come in. Mother says now.
   washerwoman: Mind the sheets! Every day, the same.
   old man: Soup’s mostly water. The water’s mostly soup.`],
  ['near theft','rookery evening',`
   washerwoman: Take them in. It smells of rain.
   tinker: One candle, and you’re wasting it on cards.
   child: Is Father back? Is that him?`],
  ['near theft','rookery night',`
   old man: Shut that window. The whole stair’s awake.
   washerwoman: Who’s down there? Oh. Only the cat.
   tinker: Don’t knock. Don’t ever knock this late.`],

  ['near theft','market',`
   baker: She owes me for eleven loaves. Eleven.
   merchant: My brother weighs honestly. That’s why he’s poor.
   fishwife: He called it perch. Perch! I nearly wept.
   porter: My back’s older than I am.
   merchant: I said Tuesday. He heard Thursday.
   baker: The well’s cloudy again. Boil it.
   porter: Lost a wheel by the well. Again.
   weaver: Blue? That was never blue.
   baker: Don’t squeeze it unless you’re buying it.
   merchant: He counts his fingers after shaking my hand.
   weaver: Feel that. No, with clean hands.
   fishwife: Talk to the cod. It listens better.
   merchant: I’d give you credit, but I’ve met you.
   porter: Somebody’s goat is eating the awning.`],
  ['near theft','market morning',`
   baker: Careful, they’re hot. I said hot.
   merchant: First coin of the day. Don’t spend it.
   porter: Where do you want it? No, truly, where?`],
  ['near theft','market midday',`
   fishwife: Fresh this morning! Smell it. Go on.
   merchant: Two for five, and you’re robbing me.
   baker: No, the small loaf. The small one.`],
  ['near theft','market evening',`
   merchant: Half price. I’m not carrying it home.
   baker: Nothing left but crusts and my temper.
   porter: One drink, I said. That was one o’clock.`],
  ['near theft','market night',`
   watchman: All shut. Go home, whoever you are.
   baker: The dough won’t knead itself. Goodnight.
   merchant: Left my scales out. Fool. Fool.`],

  ['near theft','bank',`
   lady: We don’t say poor, dear. We say thrifty.
   footman: Eleven bells in that house, and me.
   gentleman: He bowed. Not deeply. But he bowed.
   lady: Such a draft on this bridge.
   coachman: The horses eat better than I do.
   maid: She sent the soup back. Twice.
   gentleman: The harbor? One smells it. One needn’t visit.
   footman: White gloves, to carry coal. White gloves!`],
  ['near theft','bank morning',`
   maid: She isn’t awake. She’s never awake.
   coachman: Walk them round. He won’t be down yet.
   clerk: The ink’s dry and he wants it now.`],
  ['near theft','bank midday',`
   gentleman: I never carry money. Well. A little.
   lady: Walk on my left. The sun’s dreadful.
   clerk: Sign here, sir. And here. And here.`],
  ['near theft','bank evening',`
   lady: Smile. They’ve the better carriage, that’s all.
   footman: Eight for dinner. Cook expected six.
   gentleman: Another glass, and then I’ll be sensible.`],
  ['near theft','bank night',`
   coachman: They said ten o’clock. It’s gone one.
   maid: Leave a lamp. He forgets the step.
   gentleman: Which of these doors is mine?`],

  ['near theft','fish',`
   fishwife: It’s the gulls or me, this year.
   netmaker: That net’s older than my marriage. Stronger, too.
   fisherman: She’s low in the water, that one.
   netmaker: Hold this end. No. The other end.
   fisherman: Never buy a boat from a cousin.
   fishwife: My hands smell of it in church.
   child: I saw a whale. Nobody believes me.
   fisherman: No questions about the barrels, there’s a friend.`],
  ['near theft','fish morning',`
   fishwife: Boats are in. Knives out, girls.
   fisherman: Six hours out, for that bucket?
   netmaker: Fog’s lifting. Slowly, like my husband.`],
  ['near theft','fish midday',`
   netmaker: Let them dry. Stop touching them.
   fisherman: Wake me when the tide turns.
   fishwife: Last of the herring. Don’t make that face.`],
  ['near theft','fish evening',`
   fisherman: First round’s yours. You caught something.
   fishwife: Count the boats. Count them again.
   netmaker: Red sky. We’ll go out, then.`],
  ['near theft','fish night',`
   fisherman: No lantern. Just bring her in slowly.
   netmaker: Did you hear oars? I heard oars.
   fisherman: Quiet. Sound carries over the water.`],

  ['near theft','abbey',`
   monk: We pray at six. Some of us wake.
   gravedigger: They’re all good neighbors, down there.
   beggar: Bless you. Or don’t. I’m not proud.
   pilgrim: Forty miles, and the chapel’s shut.
   monk: Brother Anselm is humming again.
   gravedigger: Stony ground. Nobody thinks of the digger.
   beggar: That step’s mine. Ask anyone.
   pilgrim: I lit one for my mother.`],
  ['near theft','abbey morning',`
   monk: The bell rope’s wet. Again.
   gravedigger: Two today. Nobody I knew, thank God.
   beggar: Cold step. Colder charity.`],
  ['near theft','abbey midday',`
   monk: The beans are blessed. They’re still beans.
   pilgrim: Is it always this quiet?
   gravedigger: Best shade in the harbor, among the stones.`],
  ['near theft','abbey evening',`
   monk: Close the gate behind you. Gently.
   pilgrim: Listen. They’ve started singing.
   beggar: Evening prayers. That’s when they’re generous.`],
  ['near theft','abbey night',`
   gravedigger: I only dig at night when paid double.
   monk: Who’s there? Brother? Is that you?
   beggar: Nobody bothers you here. Nobody living.`],

  ['near theft','customs',`
   clerk: It says wool. That isn’t wool.
   porter: Crates up, crates down, and nothing’s moved.
   sailor: Nine weeks at sea. Nine days in line.
   clerk: Three copies. Not two. Three.
   captain: My papers were dry when I left.
   porter: Drop one more and we’re all paying.
   sailor: They opened my trunk. My own trunk!
   clerk: Read the label. Now read the crate.`],
  ['near theft','customs morning',`
   porter: Ship’s in. There goes breakfast.
   clerk: The line starts there. No, there.
   captain: We tied up at dawn. Still waiting.`],
  ['near theft','customs midday',`
   porter: Stand clear! That rope’s only nearly sound.
   clerk: I eat at noon. It’s noon.
   sailor: What did they call it? Contraband? It’s jam.`],
  ['near theft','customs evening',`
   clerk: Closed. Come back with better handwriting.
   porter: Last crate. You said that an hour ago.
   sailor: Paid at last. Which way’s the tavern?`],
  ['near theft','customs night',`
   sailor: Which one’s our ship? They’ve moved it.
   porter: That crate wasn’t there at supper.
   watchman: Halt! Oh. Evening, Father.`],

  // Who Tomas was. Anyone may hear these from the first day.
  ['near theft','tomas',`
   porter: Tomas could carry two of those.
   fishwife: Last winter took Tomas. Took him quick.
   child: Tomas taught me to whistle. Listen.
   neighbor: Tomas’s children still wait by the water.
   old man: Ran off? Tomas? Not from those children.
   sailor: Tomas? Drowned, friend. Last winter.
   porter: That was Tomas’s hook. Nobody uses it.
   porter: They still call Tomas on payday. Nobody laughs.
   washerwoman: Tomas’s sister hasn’t sung since winter.
   neighbor: Some say he ran off. Not Tomas.
   neighbor: Tomas owed me a song.
   washerwoman: Tomas sang worse than anyone. I miss it.
   old man: Everyone liked Tomas. Even the harbormaster.
   child: Tomas said he’d teach me to swim.`],
  ['near theft','tomas morning',`
   porter: Cold mornings, I think of Tomas.`],
  ['near theft','tomas midday',`
   porter: Tomas always shared his bread.`],
  ['near theft','tomas evening',`
   fisherman: One for us. One for Tomas.`],
  ['near theft','tomas night',`
   neighbor: Tomas walked this way, that night.`],
  ['near theft','tomas rookery',`
   washerwoman: Tomas’s shirts? The children sleep in them.`],
  ['near theft','tomas market',`
   baker: I still bake one for Tomas’s little ones.`],
  ['near theft','tomas bank',`
   footman: A docker drowned. Tomas something. Pass the salt.`],
  ['near theft','tomas fish',`
   fisherman: Nobody takes Tomas’s place at the oars.
   netmaker: Tomas knew every rope on this quay.`],
  ['near theft','tomas abbey',`
   monk: We buried Tomas in the rain.
   gravedigger: Tomas is by the wall. Someone brings flowers.`],
  ['near theft','tomas customs',`
   clerk: Tomas is on my list. Tomas is dead.`],
  // His wages. By now Bess has told the player that someone draws them.
  ['near theft','tomas ally',`
   porter: Dead since winter, and Tomas gets paid.
   neighbor: Who draws Tomas’s wages? Not his ghost.
   washerwoman: Tomas earns more now than I do.
   fishwife: Somebody signs for Tomas. Somebody with warm hands.
   porter: Another payday. Another purse for poor Tomas.
   merchant: Dead men sign nothing. Tomas signs weekly.
   old man: Ask who gets Tomas’s pay. Ask quietly.
   baker: Tomas’s wages go out. Who takes them in?
   neighbor: Lucky Tomas. Never late, never sick, always paid.
   merchant: Tomas is their best worker. Never complains.`],
  ['near theft','tomas ally bank customs',`
   clerk: Paid to Tomas. Paid to whom, exactly?`],
  ['near theft','tomas ally fish',`
   fisherman: Ivo still keeps Tomas’s cup.`],

  ['near theft','ally:senn',`
   porter: Senn looked straight at it. Saw nothing.
   sailor: Get in Senn’s line. She’s kinder lately.
   fishwife: Senn’s Tomas’s sister. Didn’t you know?
   porter: Senn kept the children on the bread list.
   neighbor: Senn laughed today. First time since winter.
   washerwoman: You’re a friend of Senn’s? Sit, then.
   baker: Senn buys three loaves. She lives alone.
   old man: Senn stood watch the night Tomas drowned.`],
  ['near theft','ally:senn night',`
   neighbor: Senn’s lamp is still lit. Always is.`],
  ['near theft','ally:senn customs',`
   clerk: Senn never forgets a kindness.`],
  ['near theft','ally:senn fish',`
   fisherman: Senn came down to look at the water.`],
  ['near theft','rival:rusk',`
   porter: Rusk wants a word with somebody. Loudly.
   maid: Rusk hasn’t slept. He jumps at paper.
   neighbor: Somebody’s talked. Rusk thinks it’s you.
   merchant: Rusk asked who you drink with.
   fishwife: Cross Rusk and you’ll cross by boat.
   old man: Rusk signed for a dead man. Ask him.
   beggar: Rusk kicked my cup. He’s looking for someone.`],
  ['near theft','rival:rusk ally:senn',`
   washerwoman: Rusk spat when Senn’s name came up.`],
  ['near theft','rival:rusk bank',`
   footman: Rusk’s counting faces on the bridge.
   coachman: Rusk looked under my coach. Under it!`],
  ['near theft','rival:rusk night',`
   neighbor: That’s Rusk’s lantern. Take the other street.`],

  ['near theft','ally:rusk',`
   porter: Rusk signed for Tomas. Now he drinks alone.
   merchant: Ask Rusk. He saw nothing, he’ll say.
   neighbor: You know Rusk? Then you know enough.
   old man: Rusk was honest once. It cost him.
   washerwoman: Rusk left coal for Tomas’s children. Quietly.
   coachman: Rusk has friends below the bridge now.
   baker: Rusk paid for my bread. Rusk did!
   maid: Rusk tipped his hat at somebody. Who?`],
  ['near theft','ally:rusk bank',`
   footman: Rusk waved them through. Rusk never waves.
   gentleman: That fellow Rusk can’t look at the water.`],
  ['near theft','ally:rusk night',`
   coachman: Rusk talks in his sleep. Names, mostly.`],
  ['near theft','rival:senn',`
   porter: Senn’s asking about someone. Your height.
   fishwife: Senn’s in a black mood. Mind yourself.
   neighbor: Senn lost a brother. Now she’s lost patience.
   washerwoman: That’s the one Senn spat about.
   fisherman: Somebody wronged Senn. I’d leave by sea.
   old man: Tomas’s sister. Senn. She doesn’t forgive.
   baker: Senn didn’t stop for bread. Just stared.
   merchant: I told Senn nothing. She didn’t believe me.`],
  ['near theft','rival:senn customs',`
   sailor: Senn opened every crate. Every single one.
   clerk: Senn says somebody buried the truth.`],
  ['near theft','rival:senn night',`
   neighbor: Senn walks at night now. Looking.`],

  ['pass ally','ally:senn',`
   Senn: I saw nothing. Keep walking.
   Senn: My brother would have liked you.
   Senn: The children ate today. Thank you.
   Senn: You have the look of no one.
   Senn: Not here. Not while the clerk’s looking.
   Senn: They spelled Tomas wrong. Even on the stone.
   Senn: If anyone asks, you’re my cousin.
   Senn: I watched the gulls just now. Only gulls.
   Senn: Tomas stood where you’re standing.
   Senn: Straighten up. You walk like a thief.
   clerk: Something wrong, Senn? You’re smiling.
   porter: Senn, you’ve let another one through.`],
  ['pass ally','ally:senn morning',`
   Senn: Up already? Or still up?
   porter: Quiet night, Senn? Quiet enough?`],
  ['pass ally','ally:senn midday',`
   Senn: Too many eyes. Later.
   sailor: Senn! Tell them it’s only jam!`],
  ['pass ally','ally:senn evening',`
   Senn: I’m nearly done. Don’t make me run.
   clerk: Go home, Senn. He won’t come back.`],
  ['pass ally','ally:senn night',`
   Senn: The steps are wet. Tomas knew them, too.
   Senn: I can’t see faces in this light. Pity.`],
  ['pass ally','ally:rusk',`
   Rusk: Lovely view of the wall, this.
   Rusk: Something in my eye. Both eyes.
   Rusk: Walk past. I’m a lamp post.
   Rusk: Never met you. Good to see you.
   Rusk: I knew Tomas. I should have said so.
   Rusk: My own hand, and it says Tomas.
   Rusk: Don’t thank me. Don’t even nod.
   Rusk: Six times I wrote Tomas. Six.
   Rusk: No friend of mine. Carry on, friend.
   footman: Somebody you know, Rusk?
   coachman: Wake up, Rusk. Somebody went by.
   maid: Rusk, who do you keep not seeing?`],
  ['pass ally','ally:rusk morning',`
   Rusk: Is it morning? I’d hoped not.
   footman: Still standing, Rusk? Barely, I see.`],
  ['pass ally','ally:rusk midday',`
   Rusk: Busy bridge. I couldn’t tell you who.
   coachman: Rusk! You waved the wrong one on!`],
  ['pass ally','ally:rusk evening',`
   Rusk: Fat carriages tonight. I notice nothing.
   maid: Eat something, Rusk. You look haunted.`],
  ['pass ally','ally:rusk night',`
   Rusk: Cold bridge. Cold water. Off you go.
   Rusk: I dreamt Tomas asked for his pay.`],

  ['pass rival','rival:senn',`
   Senn: I know what you buried.
   Senn: Show me your hands. Slowly.
   Senn: His name was Tomas. Say it.
   Senn: I check every face. Yours twice.
   Senn: My brother’s name isn’t yours to sell.
   Senn: Walk slower. I want to remember you.
   clerk: That one, Senn? Are you sure?
   porter: Let it go, Senn. Not here.
   sailor: What did you do to Senn?`],
  ['pass rival','rival:senn ally:rusk',`
   Senn: How is Rusk? Sleeping well?
   Senn: Tomas had children. Did Rusk mention them?`],
  ['pass rival','rival:senn morning',`
   Senn: Every morning I look for you.
   porter: You’re shaking, Senn. Sit down.`],
  ['pass rival','rival:senn midday',`
   Senn: Out of the crowd. Let me look.
   clerk: Senn, the line. Senn? The line!`],
  ['pass rival','rival:senn evening',`
   Senn: I don’t go home, you know.
   porter: Senn’s been staring since noon.`],
  ['pass rival','rival:senn night',`
   Senn: I brought a lantern just for you.
   Senn: Tomas had no one watching. You do.`],
  ['pass rival','rival:rusk',`
   Rusk: I know that face.
   Rusk: You. Stand where I can see you.
   Rusk: Been talking, have you?
   Rusk: Who else saw that page?
   Rusk: I’ve a good memory for boots.
   Rusk: You think Tomas was my doing?
   Rusk: One signature. You’d hang me for it?
   Rusk: Keep your hands where God sees them.
   footman: Steady, Rusk. People are looking.
   coachman: Is that the one, Rusk?
   maid: Rusk’s gone white. What did you do?`],
  ['pass rival','rival:rusk ally:senn',`
   Rusk: Tell Senn I’m not hard to find.`],
  ['pass rival','rival:rusk morning',`
   Rusk: First face I see, and it’s yours.
   maid: Good morning, Rusk. Or perhaps not.`],
  ['pass rival','rival:rusk midday',`
   Rusk: All these people, and I found you.
   footman: Rusk, let the carriage by. Rusk!`],
  ['pass rival','rival:rusk evening',`
   Rusk: Supper can wait. You can’t.
   coachman: Rusk’s sent his supper back again.`],
  ['pass rival','rival:rusk night',`
   Rusk: Nobody about. Just us, then.
   Rusk: I don’t sleep. I blame you.`],

  ['after theft','',`
   merchant: My purse. Where is my purse?
   neighbor: What’s the matter? You’ve gone pale.
   merchant: I had it a moment ago.
   neighbor: Check your pockets. Check them again.
   neighbor: That’s the second one this week.
   old man: Should have kept it in your boot.
   porter: There goes the rent.`],
  ['after theft','morning',`
   neighbor: Robbed before breakfast. What a town.`],
  ['after theft','midday',`
   merchant: In broad daylight! In front of everyone!`],
  ['after theft','evening',`
   porter: I’ll tell my wife I drank it.`],
  ['after theft','night',`
   merchant: Nobody to ask. Nobody at all.`],
  ['after theft','rookery',`
   washerwoman: Robbed? Here? By one of ours?
   child: I didn’t see. I never see.
   tinker: Taken? Next time, offer them a drink.`],
  ['after theft','market',`
   merchant: Stop weighing. I’ve been robbed.
   fishwife: Don’t look at me. I sell fish.
   baker: Pay me tomorrow, then. You always do.`],
  ['after theft','bank',`
   gentleman: Robbed! On this side of the bridge!
   lady: How much? No, don’t say it aloud.
   footman: Perhaps sir left it at cards.`],
  ['after theft','fish',`
   fisherman: Gone? Try the water. Everything ends there.
   fishwife: Gulls, was it? Gulls with fingers.
   netmaker: Somebody’s eating well tonight.`],
  ['after theft','abbey',`
   monk: Perhaps it was a lesson, brother.
   pilgrim: On holy ground? On holy ground!
   beggar: Wasn’t me. I’d have said thank you.`],
  ['after theft','customs',`
   clerk: Lost, or taken? They’re different papers.
   sailor: Nine weeks’ pay! In nine steps!
   porter: Nothing leaves here untaxed. Except that.`],
  ['after theft','tomas',`
   porter: Tomas would have given it back.
   old man: Never happened while Tomas was about.`],
  ['after theft','ally:senn',`
   neighbor: Tell Senn. No. Don’t trouble Senn.`],
  ['after theft','rival:senn',`
   merchant: Fetch Senn. She’ll turn out every pocket.`],
  ['after theft','ally:rusk',`
   gentleman: Rusk saw nothing. Rusk never sees anything.`],
  ['after theft','rival:rusk',`
   gentleman: Call Rusk. He has someone in mind.`],

  // The mark, with a hand on the purse.
  ['clutch','',`
   merchant: Who’s there?
   merchant: You’re standing very close, friend.
   porter: Do I know you?
   merchant: That’s my pocket you’re admiring.
   porter: Walk ahead of me. Go on.
   merchant: I felt that. I felt something.
   merchant: Not today. Not this purse.
   neighbor: My mother warned me about this street.`],
  ['clutch','morning',`
   porter: Too early for this. Step off.`],
  ['clutch','midday',`
   merchant: Crowded, yes. Not that crowded.`],
  ['clutch','evening',`
   porter: I’ve been drinking. I’m not blind.`],
  ['clutch','night',`
   merchant: Say something. Who walks so quietly?`],
  ['clutch','rookery',`
   tinker: I grew up here. Don’t try it.
   washerwoman: There’s nothing in there but pegs.`],
  ['clutch','market',`
   merchant: The stall’s that way. Off you go.
   baker: Buy something or stand back.`],
  ['clutch','bank',`
   gentleman: Step back. You’re in my light.
   lady: Do servants stand so close now?`],
  ['clutch','fish',`
   fisherman: I gut things for a living.
   fishwife: Hands off, or lose the fingers.`],
  ['clutch','abbey',`
   monk: That’s for the poor, child. Shame.
   pilgrim: I walked forty miles with this purse.`],
  ['clutch','customs',`
   sailor: I’ve been robbed in better ports.
   clerk: That is counted. Twice a day.`],
  ['clutch','tomas',`
   merchant: That’s for Tomas’s children. Shame on you.`],
  ['clutch','ally:senn customs',`
   captain: I’ll shout for Senn. She’s just there.`],
  ['clutch','rival:senn',`
   porter: Senn told us to watch for you.`],
  ['clutch','ally:rusk bank',`
   gentleman: I’ll call Rusk, you know. I will.`],
  ['clutch','rival:rusk',`
   footman: Rusk described you rather well.`],

  ['chase passes','',`
   porter: Mind the cart!
   neighbor: Out of the way! Out of it!
   neighbor: Somebody’s in a hurry.
   old man: In my day we outran them.
   child: Faster! They’re right behind you!
   washerwoman: Run, you fool, run!
   neighbor: Which way? Oh, every way.
   child: Can I chase somebody too?`],
  ['chase passes','morning',`
   baker: Running, at this hour? Have some bread.`],
  ['chase passes','midday',`
   porter: Stand aside! Watch coming through!`],
  ['chase passes','evening',`
   porter: Hold my cup. I want to see.`],
  ['chase passes','night',`
   neighbor: Lock the door. They’re at it again.`],
  ['chase passes','rookery',`
   washerwoman: Not through the sheets!
   child: Watch! Watch! Watch on the stairs!
   tinker: Never saw them, officer. Never saw you.`],
  ['chase passes','market',`
   merchant: Mind the eggs! Oh, the eggs.
   baker: Round the well! Round the other way!
   fishwife: My money’s on the quick one.`],
  ['chase passes','bank',`
   lady: Good heavens. Is it running?
   footman: Not on the grass, please!
   gentleman: They never run on this side.`],
  ['chase passes','fish',`
   fisherman: Jump! Go on, it’s only cold!
   netmaker: Mind my nets! Both of you!
   fishwife: Slippery there. Told you.`],
  ['chase passes','abbey',`
   monk: Walk! Walk in the cloister!
   beggar: Run quietly. People are resting here.
   gravedigger: Careful. That one’s not filled in.`],
  ['chase passes','customs',`
   clerk: Anything to declare?
   porter: Over the crates! No, around!
   sailor: Better than the theater, this.`],
  ['chase passes','tomas fish customs',`
   fisherman: Mind the edge! Remember Tomas!`],
  ['chase passes','ally:senn',`
   porter: Senn’s gone the wrong way. On purpose?`],
  ['chase passes','rival:senn',`
   sailor: That’s Senn running. God help somebody.`],
  ['chase passes','ally:rusk',`
   coachman: Rusk’s tied his boot three times.`],
  ['chase passes','rival:rusk',`
   footman: Rusk’s smiling. I don’t like it.`],

  // The collector always stops at the east end of Market Cross.
  ['second payment','tomas ally',`
   merchant: Tomas again? He drowned.
   merchant: I paid for Tomas last time, too.
   collector: It says Tomas. So you pay Tomas.
   merchant: Every week, a dead man’s share.
   merchant: Tomas hauled for me. He’d be ashamed.
   porter: Isn’t Tomas the one who drowned?
   collector: I don’t write the names. I collect.
   merchant: Read that name again. Slowly.
   baker: Two guards, to carry Tomas’s wages?`],
  ['second payment','ally:senn',`
   merchant: Does Senn know you still collect this?`],
  ['second payment','rival:senn',`
   merchant: Let Senn read that page of yours.`],
  ['second payment','ally:rusk',`
   merchant: Rusk’s mark again, beside poor Tomas.`],
  ['second payment','rival:rusk',`
   merchant: Rusk signed this one too, I see.`],

  // Nobody here may hint at what is written in it.
  ['ledger taken','ally',`
   Bess: Customs. Quickly.
   Bess: Don’t read it in the street.
   Bess: You have it? Then go. Go.
   Bess: That’s Tomas you’re carrying. Gently.
   clerk: The book’s gone. Who had the key?
   clerk: Shut the doors! Shut every door!`],
  ['ledger taken','ally morning',`
   Bess: Before the offices open. Hurry.`],
  ['ledger taken','ally midday',`
   Bess: Under your arm. Keep it covered.`],
  ['ledger taken','ally evening',`
   Bess: They’re at dinner. Go now.`],
  ['ledger taken','ally night',`
   Bess: There’s a lamp at the quay. Mine.`],
  ['ledger taken','ally:senn customs',`
   Senn: Is that it? Is he in there?`],
  ['ledger taken','rival:senn customs',`
   Senn: What are you carrying? Whose is it?`],
  ['ledger taken','ally:rusk bank',`
   Rusk: Go on. Take my name with it.`],
  ['ledger taken','rival:rusk bank',`
   Rusk: What’s that under your arm?`],

  ['arrest','',`
   guard: Got you. No, stand still.
   guard: That’s far enough.
   guard: Quick feet. Not quick enough.
   guard: Hands. Both of them.
   guard: I thought you were cleverer than that.`],
  ['arrest','morning',`
   guard: I haven’t even had my bread.`],
  ['arrest','midday',`
   guard: In front of all these people?`],
  ['arrest','evening',`
   guard: And I was nearly off home.`],
  ['arrest','night',`
   guard: Dark, isn’t it? I’ve good ears.`],
  ['arrest','rookery',`
   guard: My wife wants new shoes, you know.
   guard: Let’s talk where it’s dark.
   washerwoman: Oh, not that one. That one’s ours.`],
  ['arrest','market',`
   guard: Everyone’s watching. Smile.
   merchant: That’s the one! That’s the hand!
   fishwife: So young. Or is it the dirt?`],
  ['arrest','bank',`
   guard: You’ve no business on this side.
   guard: You don’t look as if you live here.
   lady: Take it away, would you?`],
  ['arrest','fish',`
   guard: Nobody saw. Let’s keep it so.
   guard: Can you swim? Only asking.
   fisherman: Pity. I liked that one.`],
  ['arrest','abbey',`
   guard: Put your money away. Kneel.
   guard: Here? Have you no shame?
   monk: We shall pray for you. Loudly.`],
  ['arrest','customs',`
   guard: Name. Your real one.
   guard: Turn out your pockets. Every one.
   clerk: Shall I put that under exports?`],
  ['arrest','tomas ally',`
   porter: Nobody chases whoever robs Tomas.`],
  ['arrest','ally:senn',`
   guard: Senn says go easy. Who are you?`],
  ['arrest','rival:senn',`
   guard: Senn will be pleased. Very pleased.`],
  ['arrest','ally:rusk',`
   guard: Friend of Rusk’s? He has friends?`],
  ['arrest','rival:rusk',`
   guard: Rusk wanted this one himself.`],

  ['released','',`
   neighbor: Out already? Somebody loves you.
   washerwoman: You look thinner.
   baker: Here. It’s yesterday’s. Don’t thank me.
   child: Is it true there are rats?
   old man: I had that cell. Nice window.
   neighbor: Stand downwind, would you?
   porter: We drank to you. Twice.
   child: Nell asked where you were.`],
  ['released','morning',`
   neighbor: Mind your eyes. It’s bright out.`],
  ['released','midday',`
   porter: You missed a good morning.`],
  ['released','evening',`
   washerwoman: In time for supper, at least.`],
  ['released','night',`
   watchman: They let you out at this hour?`],
  ['released','rookery',`
   washerwoman: There’s our jailbird. Mind the washing.
   tinker: Your bed’s taken. I’ll shift him.`],
  ['released','market',`
   merchant: Keep that one away from my stall.
   fishwife: Look who’s back. Count your change.`],
  ['released','bank',`
   lady: They let them out again?
   footman: The other bridge, if you please.`],
  ['released','fish',`
   fisherman: Told them nothing, I hope.
   netmaker: Sit. Mend something. Look honest.`],
  ['released','abbey',`
   monk: Your knees will recover.
   beggar: Penance? I’d have charged less.`],
  ['released','customs',`
   clerk: Your belongings. Both of them.
   sailor: I’ve had worse lodgings at sea.`],
  ['released','tomas',`
   old man: Tomas never came back. You did.`],
  ['released','ally:senn',`
   neighbor: Senn asked if they fed you.`],
  ['released','rival:senn',`
   porter: Senn wanted you kept in longer.`],
  ['released','ally:rusk',`
   porter: Rusk sent a blanket. Don’t say so.`],
  ['released','rival:rusk',`
   porter: Rusk counted the hours. So did we.`]
 ];
 // One flat list. topic is tomas, ally or rival, or empty for ordinary talk.
 const all=book.flatMap(([event,when,text])=>{
  const words=when.split(' ').filter(Boolean),friend=words.find(w=>w.startsWith('ally:')),foe=words.find(w=>w.startsWith('rival:'));
  const rule={event,ally:friend?.slice(5)||'',rival:foe?.slice(6)||'',friend:words.includes('ally'),
   districts:words.filter(w=>districts.includes(w)),parts:words.filter(w=>parts.includes(w)),
   topic:words.includes('tomas')?'tomas':foe?'rival':friend?'ally':''};
  rule.exact=!!rule.districts.length+!!rule.parts.length;
  return text.trim().split('\n').map(line=>{
   const at=line.indexOf(':');
   return {...rule,who:line.slice(0,at).trim(),text:line.slice(at+1).trim()}
  })
 });
 const topics=new Map(all.map(l=>[l.text,l.topic]));
 const recent=9;
 // Half of what the street says is about Tomas, the ally or the rival, and
 // whichever was heard least lately comes next. The other half is ordinary life.
 function wanted(said){
  const last=[...said].slice(-recent).map(t=>topics.get(t)||''),count=t=>last.filter(x=>x===t).length;
  const story=['tomas','ally','rival'].sort((a,b)=>count(a)-count(b));
  return (last.length-count(''))*2<last.length?[...story,'']:['',...story]
 }
 function next(event,{ally='',rival='',part='',district='',said=[],random=Math.random}={}){
  if(ally===rival)rival='';
  const heard=new Set(said);
  const fits=all.filter(l=>l.event===event&&!heard.has(l.text)&&
   (!l.ally||l.ally===ally)&&(!l.rival||l.rival===rival)&&(!l.friend||ally)&&
   (!l.districts.length||l.districts.includes(district))&&(!l.parts.length||l.parts.includes(part)));
  if(!fits.length)return null;
  const topic=wanted(heard).find(t=>fits.some(l=>l.topic===t));
  const same=fits.filter(l=>l.topic===topic);
  // Lines that belong to this place and hour go first. The rest can wait.
  const best=Math.max(...same.map(l=>l.exact)),pick=same.filter(l=>l.exact===best);
  const {who,text}=pick[Math.min(pick.length-1,Math.floor(random()*pick.length))];
  if(said instanceof Set)said.add(text);else said.push(text);
  return {who,text}
 }
 return {events,all,next}
})();
if(typeof module!=='undefined')module.exports=Lines;
