'use strict';
// Forma, katalog cviků: názvy podle Hevy a běžné další, typ, vybavení a svaly po hlavách.
// Aplikace ho sama nenabízí jako hotové cviky, jen podle názvu doplní svaly k Honzovým vlastním (import, editor cviku).
//   catFind(name)    -> {n (i name) nalezený název, type (TY), eq (EQ), p, s, sure 1 = jistá shoda, 0 = odhad} nebo null
//   catSuggest(q,n)  -> [{n,type,eq,p,s}] pro našeptávač názvu cviku
//   catInfo(title)   -> položka přesně podle názvu, nebo null
const catM={pc:PC,ps:PS,sa:'Serratus anterior',fd:FD,sd:SD,rd:RD,rc:'Rotator cuff',ld:LD,tm:TM,ut:UT,mt:MT,lt:LT,rh:RH,er:ER,ql:'Quadratus lumborum',bl:BL,bs:BS,br:BR,bd:BD,t1:TR[0],t2:TR[1],t3:TR[2],wf:'Wrist flexors',we:'Wrist extensors',rf:QU[0],vl:QU[1],vm:QU[2],vi:QU[3],h1:HA[0],h2:HA[1],h3:HA[2],h4:HA[3],gm:GM,ge:'Gluteus medius',gi:'Gluteus minimus',tf:'Tensor fasciae latae',am:AM,al:'Adductor longus & brevis',gr:'Gracilis',ip:'Iliopsoas',ga:'Gastrocnemius',so:'Soleus',ti:'Tibialis anterior',ra:'Rectus abdominis',ob:'Obliques',ta:'Transverse abdominis',nf:'Neck flexors',ne:'Neck extensors'};
// Řádek: typ hlavní/vedlejší svaly | název[:vybavení] | ... Vybavení je jinak podle závorky v názvu, bez závorky vlastní váha (u wr osa).
const catT=`
wr ps/pc fd t2 t3|Bench Press (Barbell)|Bench Press (Cable)|Bench Press (Dumbbell)|Bench Press (Smith Machine)|Bench Press - Wide Grip (Barbell)|Chest Press (Machine)|Chest Press (Band)|Feet Up Bench Press (Barbell)|Iso-Lateral Chest Press (Machine)|Hex Press (Dumbbell)|Dumbbell Squeeze Press:jed|Plate Press:kot|Standing Chest Press (Cable)|Bench Press (Machine)|Spoto Press (Barbell)|Flat Press (Machine)|Plate Loaded Chest Press:str
wr ps/t2 t3 pc fd|Floor Press (Barbell)|Floor Press (Dumbbell)|Board Press (Barbell)
wr ps/fd t2 t3|Decline Bench Press (Barbell)|Decline Bench Press (Dumbbell)|Decline Bench Press (Machine)|Decline Bench Press (Smith Machine)|Decline Chest Press (Machine)
wr pc/fd ps t2 t3|Incline Bench Press (Barbell)|Incline Bench Press (Dumbbell)|Incline Bench Press (Smith Machine)|Incline Chest Press (Machine)|Incline Bench Press (Cable)|Iso-Lateral Incline Press (Machine)|Reverse Grip Bench Press (Barbell)|Clavicular Press (Machine)
wr pc fd/sd t2 t3|Clavicular Shoulder Press:str
wr t2 t3/t1 ps pc fd|Bench Press - Close Grip (Barbell)|Bench Press - Close Grip (Smith Machine)
wr t1 t2 t3/ps fd|JM Press (Barbell)|JM Press (Smith Machine)
wr t2 t3/ps fd t1|Seated Dip Machine:str|Wide-Elbow Triceps Press (Dumbbell)
bw ps/fd t2 t3 pc|Chest Dip|Chest Dip (Weighted)|Ring Dips:jin
as ps/fd t2 t3 pc|Chest Dip (Assisted):str
bw t2 t3/t1 ps fd|Triceps Dip|Triceps Dip (Weighted)|Bench Dip|Floor Triceps Dip|Dip
as t2 t3/t1 ps fd|Triceps Dip (Assisted):str
bw t2 t3/ps t1 fd|Diamond Push Up|Push Up - Close Grip
bw ps/pc fd t2 t3 sa|Push Up|Push Up (Weighted)|Clap Push Ups|Kneeling Push Up|One Arm Push Up|Ring Push Up:jin|Incline Push Ups|Plank Pushup|Deficit Push Up
bw pc/fd ps t2 t3 sa|Decline Push Up
wr ps/pc fd|Chest Fly (Dumbbell)|Chest Fly (Band)|Chest Fly (Machine)|Cable Fly Crossovers:kla|Seated Chest Flys (Cable)|Single Arm Cable Crossover:kla|Decline Chest Fly (Dumbbell)|Around The World:jed|Plate Squeeze (Svend Press):kot|Chest Fly (Cable)|High Cable Fly Crossovers:kla
wr ps/pc|Butterfly (Pec Deck):str|Pec Deck:str
wr pc/ps fd|Incline Chest Fly (Dumbbell)|Low Cable Fly Crossovers:kla|Incline Chest Fly (Cable)|Incline Chest Fly (Machine)|Upper Chest Fly:kla|Upper Chest Cable Fly:kla|Low To High Fly:kla|Low To High Cable Fly:kla|Single Arm Low To High Fly:kla
bw ps/pc fd|Chest Fly (Suspension)
wr fd/sd t2 t3|Overhead Press (Barbell)|Overhead Press (Dumbbell)|Overhead Press (Smith Machine)|Seated Overhead Press (Barbell)|Seated Overhead Press (Dumbbell)|Seated Shoulder Press (Machine)|Shoulder Press (Dumbbell)|Shoulder Press (Machine Plates):str|Standing Military Press (Barbell)|Arnold Press (Dumbbell)|Kettlebell Shoulder Press:ket|Shoulder Press (Machine)|Seated Shoulder Press (Smith Machine)|Shoulder Press (Converging):str|Shoulder Press (Smith Machine)|Overhead Press (Cable)|Z Press (Barbell)
wr fd/pc sd t2 t3|Single Arm Landmine Press (Barbell)|Landmine Press (Barbell)|Viking Press (Machine)
wr fd/sd t2 t3 vl vm vi|Push Press
bw fd/sd t2 t3 ut pc|Handstand Push Up|Pike Pushup
bw fd/ra sa t2|Shoulder Taps
dur fd/sd t2 sa|Handstand Hold
wr sd/|Lateral Raise (Dumbbell)|Lateral Raise (Cable)|Lateral Raise (Band)|Lateral Raise (Machine)|Seated Lateral Raise (Dumbbell)|Single Arm Lateral Raise (Cable)|Egyptian Lateral Raise (Cable)|Lying Lateral Raise (Dumbbell)|Leaning Lateral Raise (Dumbbell)|Behind the Back Lateral Raise (Cable)|Chest Supported Lateral Raise (Dumbbell)|Incline Lateral Raise (Dumbbell)|Lean-in Lateral Raise:jed|Cuffed Lateral Raise:kla|Cuffed Standing Lateral Raise:kla|Kneeling Cuffed Lateral Raise:kla
wr fd/pc sd|Front Raise (Dumbbell)|Front Raise (Barbell)|Front Raise (Cable)|Front Raise (Band)|Plate Front Raise:kot
wr fd/sd ut lt|Overhead Plate Raise:kot|Kettlebell Halo:ket|Kettlebell Around the World:ket
bw fd/pc sd|Front Raise (Suspension)
wr rd/mt rh|Rear Delt Reverse Fly (Cable)|Rear Delt Reverse Fly (Dumbbell)|Rear Delt Reverse Fly (Machine)|Reverse Fly Single Arm (Cable)|Chest Supported Reverse Fly (Dumbbell)|Reverse Fly (Cable)|Reverse Fly (Dumbbell)|Rear Deltoid:str|Reverse Pec Deck:str|Rear Delt Row (Dumbbell)|Rear Delt Row (Cable)
bw rd/mt rh|Band Pullaparts:gum
wr rd/rc mt rh lt|Face Pull:kla|Face Pull (Cable)
wr rc/rd|Side Lying External Rotation:jed|External Rotation (Cable)|External Rotation (Dumbbell)
wr rc/fd|Internal Rotation (Cable)
wr lt/rd mt sd|Chest Supported Y Raise (Dumbbell)|Prone Y Raise (Dumbbell)
wr sd/lt mt|Standing Y Raise (Cable)|Cross Body Y Raise (Cable)
wr sd/ut fd br bd|Upright Row (Barbell)|Upright Row (Cable)|Upright Row (Dumbbell)
wr ut/mt|Shrug (Barbell)|Shrug (Cable)|Shrug (Dumbbell)|Shrug (Machine)|Shrug (Smith Machine)
wr mt rh/lt ut|Kelso Shrug (Dumbbell)|Kelso Shrug (Machine)|Chest Supported Shrug (Dumbbell)
wr ld/tm lt bl bs br|Lat Pulldown (Cable)|Lat Pulldown (Band)|Lat Pulldown (Machine)|Single Arm Lat Pulldown:kla|Vertical Traction (Machine)|Single Arm Pulldown (Machine)|Single Arm Pulldown:kla|Frontal Plane Lat Pulldown:kla|Frontal Pulldown:str|Sagittal Plane Lat Pulldown:kla|Sagittal Pulldown:str|Single Arm Sagittal Plane Pulldown:kla|Kneeling Pulldown (band):gum|Lat Pulldown - Wide Grip (Cable)
wr ld/tm bl bs br lt|Lat Pulldown - Close Grip (Cable)|Reverse Grip Lat Pulldown (Cable)|Lat Pulldown - Neutral Grip (Cable)
wr ld/mt rh tm rd br|Iso-Lateral High Row (Machine)|Dumbbell Row:jed|Single Arm Cable Row:kla|Meadows Rows (Barbell)|Single Arm Row (Machine)|High Row (Cable)
bw ld/tm lt bl bs br|Pull Up|Pull Up (Band):gum|Pull Up (Weighted)|Wide Pull Up|Ring Pull Up:jin|Kipping Pull Up|Negative Pull Up
as ld/tm lt bl bs br|Pull Up (Assisted):str
bw ld/bl bs tm br lt|Chin Up|Chin Up (Weighted)
as ld/bl bs tm br lt|Chin Up (Assisted):str
bw mt rh/ld tm rd lt br|Sternum Pull up (Gironda)
bw lt/mt rh ld|Scapular Pull Ups
bw ld/ps t2 t3 tm fd br|Muscle Up
wr ld/tm t1|Rope Straight Arm Pulldown:kla|Straight Arm Lat Pulldown (Cable)|Lat Prayer (Cable)|Cable Pullover:kla|Rope Pullover:kla
wr ld/ps t1 tm sa|Pullover (Dumbbell)|Pullover (Barbell)
wr ld/tm t1 ps|Pullover (Machine)
wr mt rh/ld tm rd br|Bent Over Row (Dumbbell)|Bent Over Row (Band)|Chest Supported Incline Row (Dumbbell)|Chest Supported T Bar Row:str|Gorilla Row (Kettlebell)|Iso-Lateral Low Row:str|Iso-Lateral Row (Machine)|Seal Row (Barbell)|Seal Row (Dumbbell)|Seated Cable Row:kla|Seated Cable Row - Bar Grip:kla|Seated Cable Row - Bar Wide Grip:kla|Seated Cable Row - V Grip (Cable)|Seated Row (Machine)|Renegade Row (Dumbbell)|Chest Supported Row (Machine)|Chest Supported Row (Dumbbell)|Row (Machine)|Low Row (Machine)|Row (Cable)|Row (Dumbbell)|Upper Back Row:str|Seated Upper Back Row:str
wr mt rh/ld tm rd br er|Bent Over Row (Barbell)|Flexion Row (Cable)|Bent Over Row (Smith Machine)|Pendlay Row (Barbell)|T Bar Row|Landmine Row|Row (Barbell)
bw mt rh/ld tm rd br bl|Inverted Row|Low Row (Suspension)
wr gm er/h1 h4 am vl ut mt|Deadlift (Barbell)|Deadlift (Band)|Deadlift (Dumbbell)|Deadlift (Smith Machine)
wr gm vl vm vi/er h1 am ut mt|Deadlift (Trap bar):osa
wr gm am/vl vm vi er h1 ut mt|Sumo Deadlift
wr er/gm ut mt h1 wf|Rack Pull
wr h1 h3 h4/gm am er|Romanian Deadlift (Barbell)|Romanian Deadlift (Dumbbell)|Romanian Deadlift (Smith Machine)|Straight Leg Deadlift|Good Morning (Barbell)|Straight Leg Deadlift (Dumbbell)|Good Morning (Smith Machine)
wr h1 h3 h4/gm am ge er|Single Leg Romanian Deadlift (Barbell)|Single Leg Romanian Deadlift (Dumbbell)
wr vl vm vi/gm am er|Squat (Barbell)|Pause Squat (Barbell)|Full Squat|Box Squat (Barbell)|Zercher Squat|Squat (Smith Machine)|Safety Bar Squat (Barbell)|Low Bar Squat (Barbell)|High Bar Squat (Barbell)
wr vl vm vi/gm am|Front Squat|Goblet Squat:jed|Kettlebell Goblet Squat:ket|Hack Squat|Hack Squat (Machine)|Pendulum Squat (Machine)|Leg Press (Machine)|Leg Press Horizontal (Machine)|Single Leg Press (Machine)|Squat (Band)|Squat (Dumbbell)|Squat (Machine)|Belt Squat (Machine)|V Squat (Machine)|Vertical Leg Press (Machine)
wr vl vm vi/gm am al|Sumo Squat (Barbell)|Sumo Squat (Dumbbell)|Sumo Squat (Kettlebell)
wr vl vm vi gm/am ge|Bulgarian Split Squat:jed|Bulgarian Split Squat (Barbell)|Bulgarian Split Squat (Dumbbell)|Bulgarian Split Squat (Smith Machine)|Dumbbell Step Up:jed|Curtsy Lunge (Dumbbell)|Lunge (Barbell)|Lunge (Dumbbell)|Reverse Lunge (Barbell)|Reverse Lunge (Dumbbell)|Split Squat (Dumbbell)|Walking Lunge (Dumbbell)|Walking Lunge (Sandbag):jin|Overhead Dumbbell Lunge:jed|Lunge (Smith Machine)|Split Squat (Barbell)
bw vl vm vi/gm am ge|Lunge|Reverse Lunge|Walking Lunge|Step Up|Pistol Squat|Assisted Pistol Squats|Lateral Lunge|Lateral Squat|Bulgarian Split Squat (Bodyweight)
bw vl vm vi/gm am|Squat (Bodyweight)|Squat (Suspension)
bw vl vm vi/gm am al|Sumo Squat
bw vl vm vi/gm ga so|Box Jump:jin|Jump Squat|Jumping Lunge|Frog Jumps|Lateral Box Jump:jin
dur vl vm vi/gm rf|Wall Sit
bw rf vl vm vi/|Sissy Squat (Weighted)|Sissy Squat|Reverse Nordic
wr rf vl vm vi/|Leg Extension (Machine)|Single Leg Extensions:str
wr h1 h2 h3 h4/|Seated Leg Curl (Machine)
wr h1 h2 h3 h4/ga|Lying Leg Curl (Machine)|Standing Leg Curls:str|Leg Curl (Machine)|Leg Curl (Cable)|Leg Curl (Dumbbell)
bw h1 h2 h3 h4/ga|Nordic Hamstrings Curls
bw h1 h2 h3 h4/gm er ga|Glute Ham Raise:str
wr gm/h1 h4 am|Hip Thrust (Barbell)|Hip Thrust (Machine)|Hip Thrust (Smith Machine)|Hip Thrust (Dumbbell)|Glute Bridge (Barbell)|Partial Glute Bridge (Barbell)|Frog Pumps (Dumbbell)
bw gm/h1 h4 am|Hip Thrust|Glute Bridge
bw gm/h1 h4 ge|Single Leg Glute Bridge|Single Leg Hip Thrust
wr gm/h1 h4 ge|Single Leg Hip Thrust (Dumbbell)|Glute Kickback (Machine)|Rear Kick (Machine)|Standing Cable Glute Kickbacks:kla|Glute Kickback (Cable)
bw gm/h1 ge|Glute Kickback on Floor|Bird Dog
wr gm/h1 h3 h4 er|Cable Pull Through:kla
bw gm/er h1 h3 h4|Reverse Hyperextension:str
bw er/gm h1 h3 h4|Back Extension (Hyperextension)|Back Extension (Weighted Hyperextension)|Superman
wr er/gm|Back Extension (Machine)|Spinal Erector Extension:str
bw ge gi/gm tf|Clamshell:gum|Fire Hydrants|Lateral Band Walks:gum|Lateral Leg Raises
wr ge gi tf/gm|Hip Abduction (Machine)|Hip Abduction (Cable)
wr al gr am/|Hip Adduction (Machine)|Hip Adduction (Cable)
dur al gr am/ob|Copenhagen Plank
wr ip/rf|Hip Flexion (Cable)|Hip Flexion (Machine)
wr ga so/|Calf Extension (Machine)|Calf Press (Machine)|Standing Calf Raise (Barbell)|Standing Calf Raise (Dumbbell)|Standing Calf Raise (Machine)|Standing Calf Raise (Smith):mul|Single Leg Standing Calf Raise (Barbell)|Single Leg Standing Calf Raise (Dumbbell)|Single Leg Standing Calf Raise (Machine)|Donkey Calf Raise (Machine)|Leg Press Calf Raise (Machine)|Hack Squat Calf Raise (Machine)|Calf Raise:str|Calf Raise (Dumbbell)
bw ga so/|Standing Calf Raise|Single Leg Standing Calf Raise
wr so/ga|Seated Calf Raise:str|Seated Calf Raise (Dumbbell)
wr ti/|Tibialis Raise (Machine)
bw ti/|Tibialis Raise
wr bl bs/br bd|21s Bicep Curl:osa|Bicep Curl (Barbell)|Bicep Curl (Cable)|Bicep Curl (Dumbbell)|Bicep Curl (Machine)|EZ Bar Biceps Curl|Kettlebell Curl:ket|Single Arm Curl (Cable)|Plate Curl:kot|Waiter Curl (Dumbbell)|Bicep Curl (Band)|Supported Biceps Curl:jed|Seated Biceps Curl:jed|Single Arm Biceps Curl (Machine)|Rope Twist Curl:kla
bw bl bs/br bd|Bicep Curl (Suspension)
wr bl/bs br bd|Seated Incline Curl (Dumbbell)|Incline Curl (Dumbbell)|Behind the Back Curl (Cable)|Drag Curl|Bayesian Curl (Cable)|Incline Curl (Cable)|Lying Curl (Dumbbell)|Single Arm Incline Curl (Dumbbell)
wr bs br/bl bd|Preacher Curl (Barbell)|Preacher Curl (Dumbbell)|Preacher Curl (Machine)|Concentration Curl:jed|Preacher Curl (Cable)|Single Arm Preacher Curl:jed|Single Arm Preacher Curl (Dumbbell)|Single Arm Preacher Curl (Machine)
wr bs/bl br bd|Spider Curl (Barbell)|Spider Curl (Dumbbell)|Overhead Curl (Cable)
wr br bd/bl bs|Hammer Curl (Dumbbell)|Hammer Curl (Cable)|Hammer Curl (Band)|Cross Body Hammer Curl:jed|Rope Cable Curl:kla|Pinwheel Curl (Dumbbell)|Preacher Hammer Curl (Dumbbell)|Seated Hammer Curl (Dumbbell)|Hammer Curl (Machine)|Single Arm Hammer Curl (Machine)
wr bd/br bl bs|Brachioradialis Curl (Cable)
wr bd br/we bl bs|Reverse Curl (Barbell)|Reverse Curl (Cable)|Reverse Curl (Dumbbell)|Reverse EZ-Bar Curl|Cuffed Reverse Curl:kla|Reverse Grip Concentration Curl:jed
wr bl bs/bd br we|Zottman Curl (Dumbbell)
wr t2 t3/t1|Triceps Pushdown:kla|Triceps Pressdown:kla|Triceps Rope Pushdown:kla|Single Arm Triceps Pushdown (Cable)|Triceps Kickback (Cable)|Triceps Kickback (Dumbbell)|Triceps Extension (Machine)|One-Arm Cable Cross Body Triceps Extension:kla|Reverse Grip Triceps Pushdown (Cable)|Cuffed Triceps Extension:kla|Cuffed Triceps Pushdown:kla
wr t1/t2 t3|Overhead Triceps Extension (Cable)|Triceps Extension (Barbell)|Triceps Extension (Cable)|Triceps Extension (Dumbbell)|Single Arm Tricep Extension (Dumbbell)|Seated Triceps Press:jed|Skullcrusher (Barbell)|Skullcrusher (Dumbbell)|Overhead Triceps Extension (Dumbbell)|Overhead Triceps Extension (Barbell)|Overhead Triceps Extension (Machine)|Katana Triceps Extension (Cable)|Skullcrusher (Cable)|Incline Skullcrusher (Barbell)|Incline Skullcrusher (Dumbbell)|Incline Skullcrusher (Smith Machine)
bw t1/t2 t3|Triceps Extension (Suspension)
wr wf/|Behind the Back Bicep Wrist Curl (Barbell)|Seated Palms Up Wrist Curl:jed|Seated Wrist Curl (Barbell)|Wrist Curl (Cable)|Wrist Curl (Dumbbell)|Single Arm Wrist Curl:kla|Single Arm Wrist Curl (Dumbbell)
wr wf/bd|Forearm Pronation (Cable)|Forearm Pronation (Dumbbell)|Pronation:kla
wr bd we/|Radial Deviation (Cable)|Radial Deviation (Dumbbell)
wr we/|Seated Wrist Extension (Barbell)|Reverse Wrist Curl (Dumbbell)|Reverse Wrist Curl (Cable)
wr we wf/|Wrist Roller:jin
dur wf/ld lt|Dead Hang
bw nf/|Lying Neck Curls|Lying Neck Curls (Weighted):kot
bw ne/ut|Lying Neck Extension|Lying Neck Extension (Weighted):kot
wr nf/|Neck Flexion (Machine)
wr ne/ut|Neck Extension (Machine)
bw ra/ob|Crunch|Crunch (Weighted)|Decline Crunch|Decline Crunch (Weighted)|Sit Up|Sit Up (Weighted)|Toe Touch
wr ra/ob|Cable Crunch:kla|Crunch (Machine)
bw ra/ip ob|Hanging Knee Raise|Hanging Leg Raise|Knee Raise Parallel Bars|Leg Raise Parallel Bars|Lying Knee Raise|Lying Leg Raise|Reverse Crunch|Jackknife Sit Up|Jack Knife (Suspension)|V Up|Ab Scissors|Flutter Kicks
bw ra/ip ob ld wf|Toes to Bar
bw ra/ob ta ld|Ab Wheel:jin|Dragon Flag|Dragonfly
bw ra ta/ob ip|Hollow Rock|Dead Bug
bw ob ra/ip|Bicycle Crunch|Bicycle Crunch Raised Legs|Elbow to Knee|Spiderman
bw ob/ra|Oblique Crunch|Heel Taps|Russian Twist (Bodyweight)|Russian Twist (Weighted):kot
wr ob/ra ta|Cable Twist (Down to up):kla|Cable Twist (Up to down):kla|Torso Rotation:str|Landmine 180
wr ob ta/ra|Cable Core Palloff Press:kla|Cable Core Pallof Press:kla
bw ob ql/|Side Bend
wr ob ql/|Side Bend (Dumbbell)
dur ra ta/ob|Plank
dur ob/ta ql ge|Side Plank
dur gm er/h1 t1 ra|Reverse Plank
dur ra ip/rf t1|L-Sit Hold
dur ld ra/tm lt ta|Front Lever Hold
bw ld ra/tm lt ta|Front Lever Raise
wr gm vl vm vi/h1 er ut mt fd|Clean|Hang Clean|Power Clean|Kettlebell Clean:ket
wr gm vl vm vi/er ut mt h1 fd sd t2|Clean and Jerk|Clean and Press
wr gm vl vm vi/er ut mt h1 wf|Clean Pull|Deadlift High Pull|Kettlebell High Pull:ket
wr gm vl vm vi/er ut mt h1 sd|Snatch|Hang Snatch|Power Snatch|Dumbbell Snatch:jed|Kettlebell Snatch:ket
wr vl vm vi/gm fd sd er|Overhead Squat
wr vl vm vi fd/gm am sd t2 t3|Thruster (Barbell)|Thruster (Kettlebell)|Landmine Squat and Press|Wall Ball:jin
wr fd/sd t2 vl vm vi|Press Under|Split Jerk
wr ut/gm vl ga mt|Jump Shrug
wr gm h1 h3 h4/er|Kettlebell Swing:ket
wr ob fd/gm sd ta vl|Kettlebell Turkish Get Up:ket
wr mt rh/vl vm vi gm ld|Squat Row:kla
wr ra ld/ob fd|Ball Slams:jin
bw vl vm vi/ps fd t2 ra|Burpee|Burpee Over the Bar|Burpee Broad Jumps
bw ra ip/ob fd|Mountain Climber
bw ra fd/vl ta sa|Bear Crawl
bw ip/ga vl|High Knees|High Knee Skips
bw ga/sd ge|Jumping Jack
wd wf ut/er ob ge|Farmers Walk:jin
wd ob wf/ql ut ge|Suitcase Carry (Dumbbell)
wd vl vm vi/gm ga so|Sled Push:jin
wd gm h1/vl mt rh|Sled Pull:jin
dd /|Cycling:str|Elliptical Trainer:str|Hiking|Rowing Machine:str|Running|Sprints|Swimming|Treadmill:str|Walking|Recumbent Bike:str|Ski Erg:str|Incline Walk:str
dur /|Aerobics|Air Bike:str|Battle Ropes:jin|Boxing|Climbing|HIIT|Jump Rope:jin|Skating|Skiing|Snowboarding|Spinning:str|Stretching|Warm Up|Yoga|Pilates|Downward Dog
st /|Stair Machine:str|Stair Machine (Floors):str|Stair Machine (Steps):str`;
const catE={barbell:'osa',dumbbell:'jed',machine:'str',cable:'kla','smith machine':'mul',band:'gum',suspension:'jin',kettlebell:'ket',plate:'kot',bodyweight:'bez'};

// Slova: zkratky, hovorové názvy, čeština a pár německých názvů na jeden tvar. Víceslovné první.
const catW=[['pull ?downs?','pulldown'],['push ?downs?|press ?downs?','pushdown'],['pull ?ups?','pullup'],['push ?ups?|press ups?|klik(y|u)?|liegestutz\\w*','pushup'],['chin ?ups?|shyby podhmatem','chinup'],['step ?ups?','stepup'],['sit ?ups?|sedy? ?lehy?','situp'],['skull ?crushers?|french press|lying triceps? extensions?|francouzsk\\w* (tlak|zdvih)\\w*','skullcrusher'],['smith( machine)?|multipress','smithmachine'],['trap bar|hex bar','trapbar'],['ez ?-?bar|ezka|ez osa','barbell'],['pec ?dec?k|butterfly|motyl\\w*|peck? deck','pecdeck'],
 ['rdls?|rumunsk\\w*( mrtvy tah)?','romanian deadlift'],['sldls?|stiff ?-?leg(ged)? deadlifts?|(mrtvy tah s )?(natazenyma|propnutyma) nohama','straight leg deadlift'],['ohp|military press|tlaky? nad hlav\\w*','overhead press'],['bss|bulhar\\w*( drep\\w*)?|bulgarians?( squats?)?$','bulgarian split squat'],['cgbp|close grip bench( press)?|bench( press)? (na )?uzk\\w*( uchop\\w*)?','bench press close grip'],['t ?-?bar','tbar'],['pallof+|palof+','pallof'],['good ?mornings?','goodmorning'],['cross ?overs?','fly crossover'],['pec fly\\w*|chest fly\\w*|rozpazky|rozpazovani','chest fly'],
 ['jednorucky|jednoruck\\w*|jednorucn\\w*|kurzhantel\\w*|dbs?|hantle|dumb?bell?s?','dumbbell'],['velk\\w* cink\\w*|s osou|osou?|obouruc\\w*|langhantel|bb','barbell'],['kladk\\w*|kabelov\\w*|protismern\\w*|kabelzug|cables','cable'],['(na )?stroj\\w*|maschine|machines','machine'],['kbs?|kettlebell?y|kettlebells','kettlebell'],['gumou|gumy|bands','band'],
 ['(horni|vrchni)? ?(stahovani|stahovak)( horni)?( cable)?( na hrudnik| k hrudniku| za hlavu)?|lat ?pull|latzug','lat pulldown'],['mrtvy? tah\\w*|mrtvol\\w*|kreuzheben','deadlift'],['drep\\w*|kniebeuge\\w*','squat'],['shyb\\w*|klimmzug\\w*','pullup'],['bankdrucken|bench ?press\\w*|bench$|benc|tlaky? (na )?(rovn\\w* )?lavi\\w*','bench press'],['schragbank\\w*|(na )?sikm\\w*( lavi\\w*)?|incl','incline'],['tlaky? na ramena|ramen\\w* tlak\\w*|schulterdrucken|shoulder presses','shoulder press'],['leg ?-?press\\w*|legpress|tlaky? nohama|beinpresse','leg press'],
 ['predkop\\w*|beinstrecker','leg extension'],['zakop\\w*|beinbeuger','leg curl'],['vypon\\w*|wadenheben','calf raise'],['vypad\\w*|ausfallschritt\\w*','lunge'],['upaz\\w*|seitheben|side raises?|laterals?$|lat raises?','lateral raise'],['predpaz\\w*|frontheben','front raise'],['prita\\w*|rudern','row'],['bicepsov\\w*( zdvih\\w*)?|biceps curls?|bizeps\\w*','bicep curl'],['kladivov\\w*( zdvih\\w*)?|hammers$','hammer curl'],['tricepsov\\w* (stahov\\w*|tlak\\w*|extenz\\w*)|triceps na cable|trizeps\\w*','triceps pushdown'],['bradla|kliky na bradlech|dips','dip'],['zkracov\\w*|sklapov\\w*','crunch'],['pokrc\\w* ramen\\w*|trapezy|shrugs','shrug'],['hip thrusts?','hip thrust'],['glute drive','hip thrust machine'],['(pri|do)naz\\w*|adduct(or|ors|ion|ions)|adduktor\\w*','hip adduction'],['(od|u)naz\\w*|abduct(or|ors|ion|ions)|abduktor\\w*','hip abduction'],['prkno|planks','plank'],['v ?sede|sedici|sitting|im sitzen','seated'],['v ?stoje|stehend','standing'],['v ?leze|v ?lehu|liegend|prone|laying','lying'],['jednonoz\\w*|1 ?-?leg|one ?-?leg(ged)?|single ?-?leg(ged)?','single leg'],['sagital','sagittal'],['machine ?low','machine low'],['face ?pulls?','face pull'],['jednou rukou|1 ?-?arm|one ?-?arm(ed)?|single ?-?arm(ed)?|sa|unilateral','single arm'],['sirok\\w*( uchop\\w*)?','wide grip'],['uzk\\w*( uchop\\w*)?','close grip'],['beh|bezecky pas|jogging|run','running'],['chuze|walk','walking'],['kolo|rotoped|bike|bicycle|biking','cycling'],['flys?|flyes|flies|flyers','fly'],['delts?|deltoid|deltoids','delt'],['tricep','triceps'],['biceps','bicep'],['overhead extensions?( triceps)?','overhead triceps extension'],['ab(dominal)? crunch\\w*','crunch'],['glutes?','glute'],['hams|hamstrings','hamstring'],['ext','extension'],['inc','incline'],['wrists','wrist'],['db','dumbbell'],['supported','supported'],['seated cable row|cable row','seated cable row'],['bent ?-?over','bentover'],['reverse (fly|pec ?deck|pecdeck)','rear delt reverse fly'],['straight ?-?arm','straight arm'],['pull ?-?through','pullthrough'],['isolateral|iso lateral','isolateral']].map(([a,b])=>[new RegExp('(^| )(?:'+a+')(?= |$)','gm'),'$1'+b]);
const catStop=new Set(['the','with','on','a','of','na','s','se','v','do','k','za','with','using','for','and','plates','grip','variation','style']);
/** Názvy na slova v jednotném tvaru. Celý seznam najednou, po řádcích, aby se výrazy nespouštěly pro každý název zvlášť. */
const catNorms=a=>{let q=a.map(t=>nz(t).replace(/['’`´]/g,'').replace(/[^a-z0-9а-я]+/g,' ').trim()).join('\n');for(const[x,b]of catW)q=q.replace(x,b);return q.split('\n').map(t=>t.replace(/ +/g,' ').trim())},catNorm=t=>catNorms([t])[0];
const catWords=q=>[...new Set(q.split(' ').filter(w=>w&&!catStop.has(w)).map(w=>/(ch|sh|ss|x)es$/.test(w)?w.slice(0,-2):w.length>3&&/[^s]s$/.test(w)&&w!='triceps'?w.slice(0,-1):w))];
let catC=null,catX=null;
/** Rozbalený katalog {L položky, T podle názvu}, sestaví se až při prvním použití. */
const catAll=()=>{if(catC)return catC;const L=[],T=new Map;
 for(const q of catT.trim().split('\n')){const[h,...N]=q.split('|'),i=h.indexOf(' '),type=h.slice(0,i),[p,s]=h.slice(i+1).split('/').map(a=>a.split(' ').filter(Boolean).map(c=>{if(!catM[c])throw new Error('catalog: '+c);return catM[c]}));
  for(const z of N){const e=z.length>4&&z[z.length-4]==':'?z.slice(-3):'',n=e?z.slice(0,-4):z,u=(n.match(/\(([^)]+)\)$/)?.[1]||'').toLowerCase(),x={n,type,eq:e||catE[u]||(type=='wr'?'osa':'bez'),p,s};L.push(x);T.set(n.toLowerCase(),x)}}
 return catC={L,T}};
/** Rejstřík pro volné hledání: K podle slov, B podle názvu bez závorky, idf vzácnost slova. Jen když přesný název nestačí. */
const catIdx=()=>{if(catX)return catX;const{L}=catAll(),K=new Map,B=new Map,df={};
 const NR=catNorms(L.map(x=>x.n)),BR0=catNorms(L.map(x=>x.n.replace(/\s*\([^)]*\)$/,'')));
 for(let i=0;i<L.length;i++){const x=L[i];x.nr=NR[i];x.w=catWords(x.nr);x.b=catWords(BR0[i]).sort().join(' ');if(!K.has(x.nr))K.set(x.nr,x);const k=[...x.w].sort().join(' ');if(!K.has(k))K.set(k,x);if(!B.has(x.b))B.set(x.b,[]);B.get(x.b).push(x);for(const a of x.w)df[a]=(df[a]||0)+1}
 return catX={L,K,B,idf:w=>df[w]?Math.log(1+L.length/df[w]):4.5}};
const catInfo=t=>catAll().T.get(String(t).trim().toLowerCase())||null;
const catEqW={dumbbell:'jed',barbell:'osa',cable:'kla',machine:'str',smithmachine:'mul',kettlebell:'ket',band:'gum',bodyweight:'bez',plate:'kot'};
const catOut=(x,sure,eq)=>({n:x.n,name:x.n,type:x.type,eq:eq||x.eq,p:[...x.p],s:[...x.s],sure});
/** Najde cvik podle názvu: přesně, po sjednocení slov, bez závorky, podle podobnosti, nakonec obecným odhadem z muscles.js. */
function catFind(t){
 const x=catInfo(t);if(x)return catOut(x,1);
 const C=catIdx(),q=catNorm(t),w=catWords(q);if(!w.length)return null;
 const y=C.K.get(q)||C.K.get([...w].sort().join(' '));if(y)return catOut(y,1);
 const eq=w.map(a=>catEqW[a]).find(Boolean),nb=w.filter(a=>!catEqW[a]).sort().join(' '),as=/assist|dopomoc/.test(q);
 // Stejný název, jiné nebo chybějící vybavení: svaly se vezmou z nejbližší varianty.
 const b=C.B.get(nb);if(b){const z=b.find(a=>eq&&a.eq==eq)||b.find(a=>eq?a.type=='wr':1)||b[0];return catOut(z,1,eq)}
 let bst=null,bs=0;const W=w.map(a=>[a,catEqW[a]?1:C.idf(a)]),sa=sumBy(W,a=>a[1]);
 for(const z of C.L){let c=0,sb=0;for(const a of z.w)sb+=a=='bench'?1:catEqW[a]?1:C.idf(a);for(const[a,v]of W)if(z.w.includes(a))c+=v;if(!c)continue;let k=2*c/(sa+sb);if(eq&&z.eq!=eq)k-=.06;if(as!=(z.type=='as'))k-=.25;if(k>bs){bs=k;bst=z}}
 if(bst&&bs>=.62)return catOut(bst,bs>=.86?1:0,eq);
 const g=guess(t)||guess(q);if(g)return{n:'',name:'',type:/bodyweight/.test(q)?'bw':'wr',eq:eq||'jin',p:[...g[1]],s:[...g[2]],sure:0};
 return bst&&bs>=.45?catOut(bst,0,eq):null}
/** Našeptávač: všechna slova dotazu musí být začátkem některého slova názvu. */
function catSuggest(q,limit=8){const a=nz(q).split(/[^a-z0-9]+/).filter(Boolean);if(!a.length)return[];const C=catIdx(),f1=(k,w)=>k.every(p=>w.some(b=>b.startsWith(p))),al=catWords(catNorm(q)),o=[];
 // Vybavení v závorce řadí méně než slovo navíc: „lateral raise“ je Lateral Raise (Dumbbell), ne Lateral Leg Raises.
 for(const x of C.L){const w=nz(x.n).split(/[^a-z0-9]+/).filter(Boolean),n=nz(x.n.replace(/\([^)]*\)/g,'')).split(/[^a-z0-9]+/).filter(Boolean).length,h=f1(a,w)?2:al.length&&f1(al,x.w)?1:0;if(h)o.push([h*100+(w[0].startsWith(a[0])?20:0)-w.length-n*2,x])}
 return o.sort((x,y)=>y[0]-x[0]).slice(0,limit).map(([,x])=>catOut(x,1))}
