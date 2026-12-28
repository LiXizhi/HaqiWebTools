// Coordinates are in island space. The last two values give the offset from
// the discovery to the second player, with the first player opposite them.
function place(zone,name,en,x,y,dx,dy){
    return {zone,name,en,x,y,a:{x:x-dx,y:y-dy},b:{x:x+dx,y:y+dy}};
}

// Keep the first pair in sight of the new character's starting position.
export const roamPlaces=[
    place('camp','西帐篷旁','by the west tent',1580,1800,100,50),
    place('camp','青龙身旁','by the Azure Dragon',1800,1520,110,-40),
    place('camp','观星台前','in front of the observatory',2240,1200,110,-30),
    place('camp','训练林弯道','at the bend in the forest trail',2480,910,110,30),
    place('camp','北路石堆','by the rocks on the north road',1600,710,100,50),
    place('camp','学院石径','on the path by the academy',1140,1210,50,-100),
    place('camp','西路花丛','by the flowers on the west trail',1040,2010,90,-70),
    place('camp','西南海湾','by the southwest bay',1000,2730,110,30),
    place('camp','南路岔口','at the fork in the south road',1700,2190,80,90),
    place('camp','南门小径','on the path to the south gate',1910,2620,50,-100),
    place('camp','码头东岸','on the beach east of the pier',2200,2890,110,0),
    place('camp','霸王虎路口','by the Tyrant Tiger',2690,2300,110,-30),

    place('town','小镇广场南侧','just south of the town square',3480,3120,80,90),
    place('town','南岸沙滩','on South Beach',3850,3770,90,-70),
    place('town','东海岸','on the east shore',4660,2980,110,-30),
    place('town','金色山谷东口','at the east end of Golden Valley',4010,1940,50,-100),
    place('town','雪山小径','on the snowy mountain trail',2565,995,110,-30),
    place('town','西部密林','in the Western Woods',1310,1860,80,-90),
];
