const heart='M8 18Q-3 8 4 6q2-1 4 2 2-3 4-2 7 2-4 12Z';
const talk='M2 5h12v10H8l-4 4v-4H2Zm3 5h6';
const memory='M2 12a6 6 0 1 1 1 4M2 7v5h5M8 9v4l3 1';
const note='M3 3h10v18H3ZM6 8h4M6 12h4M6 16h2';
const ask='M16 8a3 3 0 1 1 4 2l-1 2v1M19 17h.01';
const yes='M16 12l2 2 4-5';
const flash='M19 8v8M16 12h6';
const wait='M16 12h.01M19 12h.01M22 12h.01';
const back='M16 10h3a3 3 0 0 1 0 6h-2M18 8l-2 2 2 2';

export function heartPhrases(line){
    return {
        jGuess:line('22-01','Can I guess?','让我猜猜好吗？','当ててみてもいい？','내가 맞혀 봐도 돼?',heart+ask),
        jTry:line('22-02','Go ahead!','猜猜看！','いいよ、当てて！','좋아, 맞혀 봐!',heart+yes),
        jClose:line('22-03','Was I close?','猜得接近吗？','惜しかった？','비슷했어?',note+ask),
        jWhy:line('22-04','What made you think that?','你怎么会这么想？','どうしてそう思ったの？','어떻게 그렇게 생각했어?',talk+ask),
        jRecall:line('22-05','I remember what you said.','我记得你说过的话。','言ってたことを覚えてるよ。','네가 한 말을 기억해.',memory+yes),
        jHunch:line('22-06','Just a feeling.','凭感觉猜的。','なんとなくだよ。','그냥 느낌이야.',heart+wait),
        jShow:line('22-07',"I'll show you!",'我来揭晓！','見せてあげる！','내가 보여 줄게!',note+flash),
        jGlad:line('22-08','You remembered!','你还记得呀！','覚えててくれたんだ！','기억해 줬구나!',heart+flash),
        jMeant:line('22-09',"Here's what I meant.",'我当时是这么想的。','あの時はこう思ったんだ。','그땐 이렇게 생각했어.',talk+back),
        jKnew:line('22-10','I had a feeling!','我就有这种感觉！','そんな気がしたよ！','그럴 줄 알았어!',memory+flash),
        jNow:line('22-11','Now I get it!','这下我懂了！','やっとわかった！','이제 알겠어!',talk+flash),
        jStill:line('22-12','Would you still pick that?','现在你还会这么选吗？','今も同じ方を選ぶ？','지금도 같은 걸 고를 거야?',memory+ask),
        jYes:line('22-13','I would!','还会！','うん、選ぶよ！','응, 그럴 거야!',note+yes),
        jMaybe:line('22-14','Maybe not this time.','这次也许会换一个。','今度は違うかも。','이번엔 다를지도 몰라.',note+wait),
        jAgain:line('22-15','Want to try again tomorrow?','明天还想一起试试吗？','明日も一緒にやってみる？','내일도 같이 해 볼래?',heart+back+ask)
    };
}
