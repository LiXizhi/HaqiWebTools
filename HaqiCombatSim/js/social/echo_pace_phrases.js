// The squares by the flag count steps. The same marker on the right
// tells a partner whether we can start now, pause, or catch a gust.
const flag = 'M13 15V3L4 6l9 3';
const one = flag + 'M11 18h2v2h-2Z';
const two = one + 'M6 18h2v2H6Z';
const three = two + 'M1 18h2v2H1Z';
const ask = 'M16 8a3 3 0 1 1 4.5 2.6L19 12v1M19 17h.01';
const shout = 'M19 5v8M19 17h.01';
const go = 'M16 12h6l-3-3M22 12l-3 3';
const oneBeat = 'M17 10l2-2v8M17 16h4';
const twoBeats = 'M16 10a3 3 0 1 1 5 2l-5 5h6';
const gust = 'M16 11h4a2 2 0 1 0-2-2M16 15h3a2 2 0 1 1-2 2';
const plus = 'M16 12h6M19 9v6';
const check = 'M16 12l2 2 4-5';
const heart = 'M19 16c-8-6-2-10 0-6 2-4 8 0 0 6Z';
const shoe = 'M2 7h4q2 6 6 6l2 2v3H2ZM2 15h9M7 11l2-2';
const clock = 'M14 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0ZM8 8v4l3 2';
const wind = 'M2 9h8a3 3 0 1 0-3-3M2 13h10a2 2 0 1 1-2 2M3 17h3';
const eye = 'M1 12q7-10 13 0-6 10-13 0ZM10 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z';
const other = 'M8 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM1 19q3-10 8 0M9 12h5l-2-2M14 12l-2 2';
const swap = 'M2 8h12l-3-3M14 8l-3 3M14 16H2l3-3M2 16l3 3';
const back = 'M3 10a6 6 0 1 1 1 6M2 5v5h5M9 8v4l2 2';
const hand = 'M2 12h5l2 2h4q2 2-1 3l-5 3-5-2ZM8 14H5M5 7h6M8 4v6';
const pair = 'M7 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM14 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM1 18q3-10 7 0 4-10 7 0';
const calendar = 'M2 6h12v14H2ZM5 4v4M11 4v4M2 10h12M6 15h4l-2-2M10 15l-2 2';

export function pacePhrases(line) {
    return {
        pFar:line('19-01', 'How far away is yours?', '你那边还差几步？', 'そっちはあと何歩？', '그쪽은 몇 걸음 남았어?',
            flag + ask),
        pMove:line('19-02', 'Can yours move right away?', '你那边能马上出发吗？', 'そっちはすぐ動ける？', '그쪽은 바로 움직일 수 있어?',
            shoe + ask),
        pGoNow:line('19-03', 'Mine can go now.', '我这边现在就能走。', 'こっちはすぐ行けるよ。', '이쪽은 바로 갈 수 있어.',
            shoe + go),
        pRest1:line('19-04', 'Mine has to wait one beat.', '我这边得先等一拍。', 'こっちは一拍待ってからだよ。', '이쪽은 한 박자 기다려야 해.',
            clock + oneBeat),
        pRest2:line('19-05', 'Mine has to wait two beats.', '我这边得先等两拍。', 'こっちは二拍待ってからだよ。', '이쪽은 두 박자 기다려야 해.',
            clock + twoBeats),
        pWind:line('19-06', 'The wind gives mine an extra step.', '风能帮我这边多走一步。', 'こっちは風でもう一歩進めるよ。', '이쪽은 바람 덕에 한 걸음 더 가.',
            wind + plus),
        pSteps1:line('19-07', 'One step to go!', '还差一步！', 'あと一歩！', '한 걸음 남았어!',
            one + shout),
        pSteps2:line('19-08', 'Two steps to go!', '还差两步！', 'あと二歩！', '두 걸음 남았어!',
            two + shout),
        pSteps3:line('19-09', 'Three steps to go!', '还差三步！', 'あと三歩！', '세 걸음 남았어!',
            three + shout),

        pRun10:line('19-10', 'One step, starting now!', '还差一步，不用等！', 'あと一歩。すぐ行けるよ！', '한 걸음 남았어. 바로 갈 수 있어!',
            one + go),
        pRun11:line('19-11', 'One beat, then one step!', '还差一步，得先等一拍。', 'あと一歩。まず一拍待つよ。', '한 걸음 남았어. 한 박자 쉬고 가.',
            one + oneBeat),
        pRun12:line('19-12', 'Two beats, then one step!', '还差一步，得先等两拍。', 'あと一歩。まず二拍待つよ。', '한 걸음 남았어. 두 박자 쉬고 가.',
            one + twoBeats),
        pRun20:line('19-13', 'Two steps, starting now!', '还差两步，不用等！', 'あと二歩。すぐ行けるよ！', '두 걸음 남았어. 바로 갈 수 있어!',
            two + go),
        pRun21:line('19-14', 'One beat, then two steps!', '还差两步，得先等一拍。', 'あと二歩。まず一拍待つよ。', '두 걸음 남았어. 한 박자 쉬고 가.',
            two + oneBeat),
        pRun22:line('19-15', 'Two beats, then two steps!', '还差两步，得先等两拍。', 'あと二歩。まず二拍待つよ。', '두 걸음 남았어. 두 박자 쉬고 가.',
            two + twoBeats),
        pRun30:line('19-16', 'Three steps, starting now!', '还差三步，不用等！', 'あと三歩。すぐ行けるよ！', '세 걸음 남았어. 바로 갈 수 있어!',
            three + go),
        pRun31:line('19-17', 'One beat, then three steps!', '还差三步，得先等一拍。', 'あと三歩。まず一拍待つよ。', '세 걸음 남았어. 한 박자 쉬고 가.',
            three + oneBeat),
        pRun32:line('19-18', 'Two beats, then three steps!', '还差三步，得先等两拍。', 'あと三歩。まず二拍待つよ。', '세 걸음 남았어. 두 박자 쉬고 가.',
            three + twoBeats),
        pPush2:line('19-19', "Two steps with the wind's help!", '还差两步，有风帮忙！', 'あと二歩。風が押してくれる！', '두 걸음 남았어. 바람이 밀어 줘!',
            two + gust),
        pPush3:line('19-20', "Three steps with the wind's help!", '还差三步，有风帮忙！', 'あと三歩。風が押してくれる！', '세 걸음 남았어. 바람이 밀어 줘!',
            three + gust),

        pRisk:line('19-21', 'What if we wait?', '咱们要是等一等呢？', 'ちょっと待ったらどうかな？', '우리 좀 기다리면 어떨까?',
            clock + ask),
        pSee:line('19-22', 'What did you notice?', '你注意到了什么？', '何か気づいた？', '뭐가 눈에 띄었어?',
            eye + ask),
        pOther:line('19-23', 'What about yours?', '你那边呢？', 'そっちはどう？', '그쪽은 어때?',
            other + ask),
        pChange:line('19-24', 'Should we switch?', '咱们要换一个吗？', 'もう一つのほうにする？', '다른 걸로 바꿀까?',
            swap + ask),
        pBack:line('19-25', 'What changed?', '什么变了？', '何が変わった？', '뭐가 달라졌어?',
            back + ask),
        pHelp:line('19-26', 'Can I help?', '我能帮忙吗？', '手伝ってもいい？', '내가 도와줄까?',
            hand + ask),
        pDo:line('19-27', "I'm on it!", '我这就来！', '今やるよ！', '내가 할게!',
            hand + check),
        pDidIt:line('19-28', 'We did it together!', '咱俩一起做到了！', '二人でできたね！', '우리가 함께 해냈어!',
            pair + heart),
        pAgain:line('19-29', 'Same time tomorrow?', '明天这个时候再见？', '明日も同じ時間に会う？', '내일도 같은 시간에 만날까?',
            calendar + ask),
        pStay:line('19-30', 'I can wait.', '我可以等你。', '待ってるよ。', '기다릴게.',
            clock + heart),
    };
}
