// A keepsake keeps the shape of the old decision. A small clock marks a
// shared fact, an eye or heart marks a reason the speaker can choose now.
const past = 'M23 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM19 10v2l1 1';
const clock = 'M14 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0ZM8 8v4l3 2';
const heart = 'M8 19C-5 9 6 3 8 9C10 3 21 9 8 19Z';
const again = 'M2 11a6 6 0 1 1 1 5M2 6v5h5';
const show = 'M2 12q6-10 12 0-6 10-12 0ZM10 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0';
const pair = 'M7 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM14 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM1 18q3-10 7 0 4-10 7 0';
const pin = 'M14 9q0 4-6 12Q2 14 2 9a6 6 0 1 1 12 0ZM10 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0';

// Leave the right side of each icon free for the conversation cue.
const bridge = 'M2 16q6-9 12 0M2 12q6-9 12 0M2 8v10M14 8v10M8 8v4';
const turtle = 'M2 15q0-10 9-5l1 5ZM11 10q3-5 3 1l-2 2M4 15l-1 3M10 15l1 3';
const duck = 'M9 10a4 4 0 1 0-6 1L1 13h2c0 9 11 7 11-1l-6 1ZM5 7h.01M6 15q1 2 4 0';
const scarf = 'M3 6h10v6H3ZM4 12v9M8 12v9M4 18h4M10 12l1 6 3-1-1-5M8 6l-2 6';
const yarn = 'M14 11a6 6 0 1 1-12 0 6 6 0 1 1 12 0ZM3 8l8 8M6 6l7 7M7 12l-3 3M9 9l3-2M8 17q-4 4 6 3';
const leaf = 'M3 16Q0 5 14 4q1 16-11 12ZM2 19l8-10M6 14h4';
const letter = 'M2 7h12v10H2ZM2 7l6 5 6-5';
const mouse = 'M5 11a3 3 0 1 1 4-3 3 3 0 1 1 3 5L8 19ZM8 13h.01M4 17l-2 1M12 17l2 1';
const ant = 'M11 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM6 5 4 3M10 5l2-2M8 11v4M5 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0ZM2 11l6 3 6-3M2 17l6-3 6 3';
const berry = 'M2 11q0-4 6-4t6 4q0 5-6 10-6-5-6-10ZM8 7V3M8 7l-5-3M8 7l5-3M6 11h.01M10 11h.01M8 15h.01';
const swing = 'M2 4h12M5 4 3 16h10L11 4M3 16v3h10v-3';
const nest = 'M2 13h12q-1 6-6 6t-6-6ZM4 13q0-11 4-6 4-1 4 6M8 7v6M2 18l10-5';
const spring = 'M3 17q0-7 5-7t5 7M8 4v3M2 7l2 2M14 7l-2 2M2 20q3-2 6 0 3 2 6 0';
const pool = 'M2 15h12q0 4-6 4t-6-4ZM8 3q-6 8 0 8t0-8Z';
const flowers = 'M8 5c4-6 9 3 4 4 5 5-4 8-4 3-3 6-10-1-5-3-5-3 3-9 5-4ZM8 9h.01M8 13v8M8 19l5-3';

// IDs stay fixed even if a branch is moved or a translation is revised.
export function keepsakePhrases(line, {
    suggest, meet, exclaim, helped, notice, feel, mistPath, kitten, bunny, paperBoat, youngPlant, thirstyBird, smallTree,
}) {
    return {
        // Looking back together
        kWhat:line('17-01', 'What did we do first?', '我们那时先做了什么？', '先に何したっけ？', '우리 그때 뭐부터 했지?',
            clock + suggest),
        kWhy:line('17-02', 'Why did we pick that?', '我们当时为什么选它？', 'どうしてそれにしたの？', '그때 왜 그걸 골랐지?',
            heart + suggest),
        kAgain:line('17-03', 'Want to try again?', '再试一次吗？', 'もう一度やってみる？', '한 번 더 해 볼래?',
            again + suggest),
        kShow:line('17-04', 'Show me!', '给我看看！', '見せて！', '나도 보여 줘!',
            show + exclaim),
        kNext:line('17-05', 'Want to come back?', '下次还来吗？', 'また来る？', '다음에 또 올래?',
            pair + suggest),
        kMeet:line('17-06', "Let's meet here again!", '下次还在这儿见吧！', 'またここで会おうね！', '다음에도 여기서 만나자!',
            pin + meet),

        // The path
        kPathAsk:line('17-07', 'Remember that foggy path?', '记得雾里的小路吗？', '霧の中の小道、覚えてる？', '안개 낀 그 길 기억나?',
            mistPath + suggest),
        kPathThen:line('17-08', 'We lit the path together.', '我们一起照亮了小路。', '一緒に小道を照らしたね。', '우리 같이 길을 밝혔지.',
            mistPath + past),
        kPathA:line('17-09', 'It was hard to see.', '当时看不清路。', 'よく見えなかったんだ。', '앞이 잘 안 보였어.',
            mistPath + notice),
        kPathB:line('17-10', 'I was scared of the dark.', '那时我怕黑。', '暗くて怖かったんだ。', '어두워서 무서웠어.',
            mistPath + feel),
        kPathNow:line('17-11', 'The lights reach the bridge!', '灯光一直亮到桥边了！', '橋まで明かりが続いてる！', '다리까지 불이 켜졌어!',
            bridge + exclaim),
        wPath0Pick:line('17-12', "Let's take the turtle home.", '送小龟回家吧。', 'カメを家まで送ろう。', '거북이를 집에 데려다주자.',
            turtle + helped),
        wPath0Why:line('17-13', 'Why the turtle?', '为什么先送小龟？', 'どうしてカメが先なの？', '왜 거북이부터 도와줘?',
            turtle + suggest),
        wPath0A:line('17-14', 'It walks so slowly.', '它走得好慢呀。', '歩くのがゆっくりだよ。', '너무 천천히 걸어.',
            turtle + notice),
        wPath0B:line('17-15', 'I hate walking alone.', '我不喜欢一个人走。', '一人で歩くのは嫌なんだ。', '난 혼자 걷는 게 싫어.',
            turtle + feel),
        wPath1Pick:line('17-16', "Let's help the ducks cross.", '带小鸭过桥吧。', '子ガモと橋を渡ろう。', '아기 오리랑 다리를 건너자.',
            duck + helped),
        wPath1Why:line('17-17', 'Why the ducks?', '为什么先带小鸭？', 'どうして子ガモが先なの？', '왜 아기 오리부터 도와줘?',
            duck + suggest),
        wPath1A:line('17-18', 'The bridge looks slippery.', '桥上看着很滑。', '橋が滑りそうだよ。', '다리가 미끄러워 보여.',
            duck + notice),
        wPath1B:line('17-19', 'I get scared on bridges.', '我过桥时也会害怕。', '私も橋を渡るのが怖いよ。', '나도 다리를 건널 때 무서워.',
            duck + feel),

        // The kitten
        kKittenAsk:line('17-20', 'Remember the lost kitten?', '记得迷路的小猫吗？', '迷子の子猫、覚えてる？', '길 잃은 아기 고양이 기억나?',
            kitten + suggest),
        kKittenThen:line('17-21', 'We found the kitten in the fog.', '我们在雾里找到了小猫。', '霧の中で猫を見つけたね。', '안개 속에서 고양이를 찾았지.',
            kitten + past),
        kKittenA:line('17-22', 'I thought it was all alone.', '我以为它落单了。', 'ひとりだと思ったよ。', '혼자 있는 줄 알았어.',
            kitten + notice),
        kKittenB:line('17-23', 'I was worried about it.', '那时我好担心它。', 'あの子が心配だったんだ。', '난 그 애가 걱정됐어.',
            kitten + feel),
        kKittenNow:line('17-24', 'It brought us some yarn!', '它叼来毛线了！', '毛糸を持ってきたよ！', '털실을 물고 왔어!',
            yarn + exclaim),
        wKitten0Pick:line('17-25', "Let's knit it a scarf.", '给小猫织条围巾吧。', 'マフラーを編んであげよう。', '목도리를 떠 주자.',
            scarf + helped),
        wKitten0Why:line('17-26', 'Why a scarf?', '为什么先织围巾？', 'どうしてマフラーが先なの？', '왜 목도리부터 떠?',
            scarf + suggest),
        wKitten0A:line('17-27', "It's cold in the fog.", '雾里好冷。', '霧の中は寒いよ。', '안개 속은 추워.',
            scarf + notice),
        wKitten0B:line('17-28', 'I love warm scarves.', '我喜欢暖暖的围巾。', '暖かいマフラーが好き。', '난 따뜻한 목도리가 좋아.',
            scarf + feel),
        wKitten1Pick:line('17-29', "Let's make a ball of yarn.", '给小猫做个线球吧。', '毛糸玉を作ろう。', '털실 공을 만들자.',
            yarn + helped),
        wKitten1Why:line('17-30', 'Why a ball of yarn?', '为什么先做线球？', 'どうして毛糸玉が先なの？', '왜 털실 공부터 만들어?',
            yarn + suggest),
        wKitten1A:line('17-31', 'Cats love chasing balls.', '小猫爱追球。', '子猫は玉を追うのが好き。', '고양이는 공 쫓는 걸 좋아해.',
            yarn + notice),
        wKitten1B:line('17-32', 'I want to play with it.', '我想陪它玩。', '一緒に遊びたいな。', '난 같이 놀고 싶어.',
            yarn + feel),

        // The bunny
        kBunnyAsk:line('17-33', 'Remember the wet bunny?', '记得雨里的小兔吗？', '雨の中のうさぎ、覚えてる？', '비 맞던 토끼 기억나?',
            bunny + suggest),
        kBunnyThen:line('17-34', 'We kept the bunny dry.', '我们帮小兔挡了雨。', 'うさぎに傘をさしたね。', '토끼한테 우산을 씌워 줬지.',
            bunny + past),
        kBunnyA:line('17-35', 'Its ears got wet.', '那时它的耳朵淋湿了。', '耳がぬれてたんだ。', '귀가 비에 젖고 있었어.',
            bunny + notice),
        kBunnyB:line('17-36', 'I hated seeing it get wet.', '我不忍心看它淋雨。', 'ぬれてて悲しかった。', '비 맞는 걸 보니 마음이 아팠어.',
            bunny + feel),
        kBunnyNow:line('17-37', 'It brought us a huge leaf!', '它带来一片好大的叶子！', '大きな葉を持ってきたよ！', '커다란 잎을 가져왔어!',
            leaf + exclaim),
        wBunny0Pick:line('17-38', "Let's keep the letter dry.", '给信挡雨吧。', '手紙を雨から守ろう。', '편지가 젖지 않게 하자.',
            letter + helped),
        wBunny0Why:line('17-39', 'Why the letter?', '为什么先护着信？', 'どうして手紙が先なの？', '왜 편지부터 챙겨?',
            letter + suggest),
        wBunny0A:line('17-40', 'The ink might run.', '字淋湿了就看不清了。', 'インクがにじむかも。', '글씨가 번질지도 몰라.',
            letter + notice),
        wBunny0B:line('17-41', 'I love getting letters.', '我最喜欢收到信了。', '手紙をもらうのが大好き。', '난 편지 받는 게 정말 좋아.',
            letter + feel),
        wBunny1Pick:line('17-42', "Let's tuck the mouse in.", '给小鼠盖上被子吧。', 'ネズミに布団をかけよう。', '쥐한테 이불을 덮어 주자.',
            mouse + helped),
        wBunny1Why:line('17-43', 'Why the mouse?', '为什么先帮小鼠？', 'どうしてネズミが先なの？', '왜 쥐부터 도와줘?',
            mouse + suggest),
        wBunny1A:line('17-44', 'That leaf could be a blanket.', '那片叶子能当被子。', '葉っぱが布団になるよ。', '저 잎을 이불로 쓰면 돼.',
            mouse + notice),
        wBunny1B:line('17-45', 'I sleep better with a blanket.', '我盖上被子睡得更香。', '布団があるとよく眠れるんだ。', '난 이불을 덮으면 더 잘 자.',
            mouse + feel),

        // The paper boat
        kBoatAsk:line('17-46', 'Remember our paper boat?', '记得我们的纸船吗？', '二人の紙の舟、覚えてる？', '우리 종이배 기억나?',
            paperBoat + suggest),
        kBoatThen:line('17-47', 'We sailed our boat in the rain.', '我们在雨里放了纸船。', '雨の中で紙の舟を浮かべたね。', '우리 비 올 때 종이배를 띄웠지.',
            paperBoat + past),
        kBoatA:line('17-48', 'I thought the rain might stop.', '我以为雨快停了。', '雨がやみそうだったんだ。', '비가 그칠 것 같았어.',
            paperBoat + notice),
        kBoatB:line('17-49', 'I wanted to see it go far.', '我想看它漂得远远的。', '遠くまで行ってほしかった。', '난 멀리 가는 걸 보고 싶었어.',
            paperBoat + feel),
        kBoatNow:line('17-50', 'It floated back to us!', '它漂回来找我们了！', 'こっちに流れてきたよ！', '우리한테 다시 떠내려왔어!',
            paperBoat + exclaim),
        wBoat0Pick:line('17-51', "Let's take the ant across.", '载蚂蚁过河吧。', 'アリを舟で運ぼう。', '개미를 강 건너로 데려다주자.',
            ant + helped),
        wBoat0Why:line('17-52', 'Why the ant?', '为什么先载蚂蚁？', 'どうしてアリが先なの？', '왜 개미부터 태워?',
            ant + suggest),
        wBoat0A:line('17-53', "It's too far to swim.", '这么远，它游不过去。', '泳いで渡るには遠すぎるよ。', '헤엄쳐 가기엔 너무 멀어.',
            ant + notice),
        wBoat0B:line('17-54', "I can't leave it behind.", '我不想丢下它。', '置いていきたくないんだ。', '난 개미를 두고 가기 싫어.',
            ant + feel),
        wBoat1Pick:line('17-55', "Let's send a strawberry.", '用船送颗草莓吧。', '舟でイチゴを送ろう。', '배로 딸기를 보내자.',
            berry + helped),
        wBoat1Why:line('17-56', 'Why the strawberry?', '为什么先运草莓？', 'どうしてイチゴが先なの？', '왜 딸기부터 보내?',
            berry + suggest),
        wBoat1A:line('17-57', 'It fits right in the boat.', '船上刚好放得下。', '舟にぴったり入るよ。', '배에 딱 들어가.',
            berry + notice),
        wBoat1B:line('17-58', 'I love sharing treats.', '我喜欢把好吃的分给大家。', 'おやつを分けるのが好き。', '난 간식 나눠 먹는 게 좋아.',
            berry + feel),

        // The plant
        kPlantAsk:line('17-59', 'Remember our little plant?', '记得我们的小苗吗？', 'あの小さな苗、覚えてる？', '우리 새싹 기억나?',
            youngPlant + suggest),
        kPlantThen:line('17-60', 'We watered the plant.', '我们一起给小苗浇了水。', '一緒に苗に水をあげたね。', '같이 새싹에 물을 줬지.',
            youngPlant + past),
        kPlantA:line('17-61', 'Its leaves turned yellow.', '那时叶子都发黄了。', '葉が黄色くなってたよ。', '잎이 노랗게 변하고 있었어.',
            youngPlant + notice),
        kPlantB:line('17-62', 'I wanted to see it grow.', '我想看着它长大。', '育つのを見たかったんだ。', '난 자라는 걸 보고 싶었어.',
            youngPlant + feel),
        kPlantNow:line('17-63', "It's a tree now!", '小苗长成大树啦！', '大きな木になったよ！', '이제 큰 나무가 됐어!',
            smallTree + exclaim),
        wPlant0Pick:line('17-64', "Let's hang a swing.", '挂个秋千吧。', 'ブランコをつけよう。', '그네를 달자.',
            swing + helped),
        wPlant0Why:line('17-65', 'Why a swing?', '为什么先挂秋千？', 'どうしてブランコが先なの？', '왜 그네부터 달아?',
            swing + suggest),
        wPlant0A:line('17-66', 'That branch looks strong.', '那根树枝看着很结实。', 'あの枝、丈夫そうだよ。', '저 나뭇가지가 튼튼해 보여.',
            swing + notice),
        wPlant0B:line('17-67', 'I want to touch the sky!', '我想荡到天上去！', '空に手が届くといいな！', '난 하늘에 닿고 싶어!',
            swing + feel),
        wPlant1Pick:line('17-68', "Let's build a nest.", '搭个鸟窝吧。', '鳥の巣を作ろう。', '새 둥지를 만들자.',
            nest + helped),
        wPlant1Why:line('17-69', 'Why a nest?', '为什么先搭鸟窝？', 'どうして鳥の巣が先なの？', '왜 둥지부터 만들어?',
            nest + suggest),
        wPlant1A:line('17-70', 'The leaves give good shade.', '这些叶子正好能遮阳。', '葉っぱで日陰ができるよ。', '잎이 그늘을 만들어 줘.',
            nest + notice),
        wPlant1B:line('17-71', 'I hope a bird moves in.', '我希望有小鸟住进来。', '小鳥が住むといいな。', '새가 와서 살면 좋겠어.',
            nest + feel),

        // The bird
        kBirdAsk:line('17-72', 'Remember the thirsty bird?', '记得口渴的那只小鸟吗？', 'のどが渇いてた小鳥、覚えてる？', '목말라하던 새 기억나?',
            thirstyBird + suggest),
        kBirdThen:line('17-73', 'We gave the bird a drink.', '我们给小鸟喂了水。', '小鳥に水をあげたね。', '우리가 새한테 물을 줬지.',
            thirstyBird + past),
        kBirdA:line('17-74', 'It looked thirsty.', '那时它看起来很渴。', 'のどが渇いてそうだった。', '목말라 보였어.',
            thirstyBird + notice),
        kBirdB:line('17-75', 'I wanted to hear it sing.', '我想听它唱歌。', '歌を聞きたかったんだ。', '새가 노래하길 바랐어.',
            thirstyBird + feel),
        kBirdNow:line('17-76', 'The bird found a spring!', '小鸟找到一眼新泉了！', '小鳥が泉を見つけたよ！', '새가 샘을 찾았어!',
            spring + exclaim),
        wBird0Pick:line('17-77', "Let's fill the pool.", '给小水池灌满水吧。', '池に水を入れよう。', '연못에 물을 채우자.',
            pool + helped),
        wBird0Why:line('17-78', 'Why the pool?', '为什么先灌满水池？', 'どうして池が先なの？', '왜 연못부터 채워?',
            pool + suggest),
        wBird0A:line('17-79', "It's so hot out here.", '这里好热呀。', 'ここはすごく暑いよ。', '여긴 너무 더워.',
            pool + notice),
        wBird0B:line('17-80', 'I want to splash around.', '我想在水里扑腾几下。', '水遊びがしたいな。', '난 물장구치고 싶어.',
            pool + feel),
        wBird1Pick:line('17-81', "Let's water the flowers.", '给花浇水吧。', '花に水をあげよう。', '꽃에 물을 주자.',
            flowers + helped),
        wBird1Why:line('17-82', 'Why the flowers?', '为什么先浇花？', 'どうして花が先なの？', '왜 꽃부터 챙겨?',
            flowers + suggest),
        wBird1A:line('17-83', 'The soil looks dry.', '泥土看起来干了。', '土が乾いてるみたい。', '흙이 말라 보여.',
            flowers + notice),
        wBird1B:line('17-84', 'I want to see them bloom.', '我想看它们开花。', '花が咲くのを見たいな。', '난 꽃이 피는 걸 보고 싶어.',
            flowers + feel),
    };
}
