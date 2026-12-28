// A pulse marks one side's count. A plus marks the two counts together.
const pulse='M2 13h3l2-6 3 11 2-5h2';
const plus='M2 12h10M7 7v10';
const digit=[
    'M17 9l2-2v10M16 17h6',
    'M16 10a3 3 0 1 1 5 2l-5 5h6',
    'M16 7h6l-4 4a3 3 0 1 1-2 5',
    'M19 7l-4 7h7M21 10v7',
    'M22 7h-6v5a3.5 3.5 0 1 1 0 4',
    'M21 7q-5 0-5 7a3 3 0 1 0 6 0 3 3 0 0 0-6 0',
    'M16 7h6l-5 10',
    'M19 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5a3 3 0 1 0 0 6 3 3 0 1 0 0-6',
    'M17 17q5 0 5-7a3 3 0 1 0-6 0 3 3 0 0 0 6 0',
    'M13 9l2-2v10M18 10q2-6 4 0v4q-2 6-4 0Z',
];
const star='M8 5l2 4 4 1-3 3 1 5-4-2-4 2 1-5-3-3 4-1Z';
const back='M2 11a6 6 0 1 1 1 5M2 6v5h5M5 13l3 2 3-2';
const turn='M2 12a6 6 0 1 0 12 0 6 6 0 1 0-12 0ZM6 11l2-2v6';
const ask='M16 8a3 3 0 1 1 4.5 2.6L19 12v1M19 17h.01';
const check='M16 12l2 2 4-5';
const again='M16 12a3 3 0 1 1 1 3M16 9v3h3';

export function starPhrases(line){
    return {
        zAsk:line('20-01','How many beats do you have?','你那边有几拍？','そっちは何拍？','그쪽은 몇 박자야?',pulse+ask),
        zBeat1:line('20-02','I have one beat.','我这边一拍。','こっちは一拍だよ。','이쪽은 한 박자야.',pulse+digit[0]),
        zBeat2:line('20-03','I have two beats.','我这边两拍。','こっちは二拍だよ。','이쪽은 두 박자야.',pulse+digit[1]),
        zBeat3:line('20-04','I have three beats.','我这边三拍。','こっちは三拍だよ。','이쪽은 세 박자야.',pulse+digit[2]),
        zBeat4:line('20-05','I have four beats.','我这边四拍。','こっちは四拍だよ。','이쪽은 네 박자야.',pulse+digit[3]),
        zBeat5:line('20-06','I have five beats.','我这边五拍。','こっちは五拍だよ。','이쪽은 다섯 박자야.',pulse+digit[4]),
        zSum2:line('20-07',"That's two beats together!",'加起来两拍！','合わせて二拍だね！','합치면 두 박자야!',plus+digit[1]),
        zSum3:line('20-08',"That's three beats together!",'加起来三拍！','合わせて三拍だね！','합치면 세 박자야!',plus+digit[2]),
        zSum4:line('20-09',"That's four beats together!",'加起来四拍！','合わせて四拍だね！','합치면 네 박자야!',plus+digit[3]),
        zSum5:line('20-10',"That's five beats together!",'加起来五拍！','合わせて五拍だね！','합치면 다섯 박자야!',plus+digit[4]),
        zSum6:line('20-11',"That's six beats together!",'加起来六拍！','合わせて六拍だね！','합치면 여섯 박자야!',plus+digit[5]),
        zSum7:line('20-12',"That's seven beats together!",'加起来七拍！','合わせて七拍だね！','합치면 일곱 박자야!',plus+digit[6]),
        zSum8:line('20-13',"That's eight beats together!",'加起来八拍！','合わせて八拍だね！','합치면 여덟 박자야!',plus+digit[7]),
        zSum9:line('20-14',"That's nine beats together!",'加起来九拍！','合わせて九拍だね！','합치면 아홉 박자야!',plus+digit[8]),
        zSum10:line('20-15',"That's ten beats together!",'加起来十拍！','合わせて十拍だね！','합치면 열 박자야!',plus+digit[9]),
        zWho:line('20-16','Who gets the star?','谁会接到星星？','星を受け取るのは誰？','누가 별을 받을까?',star+ask),
        zRemember:line('20-17','Remember why?','还记得当时为什么这样选吗？','どうして選んだか覚えてる？','그때 왜 그렇게 골랐는지 기억나?',back+ask),
        zKnew:line('20-18','I remember!','我记得！','覚えてるよ！','기억나!',back+check),
        zAgain:line('20-19','Can we catch another star?','咱们再接一颗星星好吗？','もう一つ星を取ってみる？','우리 별 하나 더 잡아 볼까?',star+again),
        zFirst:line('20-20','Who goes first?','谁先接？','最初はどっち？','누가 먼저 받아?',turn+ask),
        zLeft:line('20-21','The one on the left.','左边的先接。','左が先だよ。','왼쪽이 먼저야.',star+'M22 12h-6l3-3M16 12l3 3'),
        zRight:line('20-22','The one on the right.','右边的先接。','右が先だよ。','오른쪽이 먼저야.',star+'M16 12h6l-3-3M22 12l-3 3'),
    };
}
