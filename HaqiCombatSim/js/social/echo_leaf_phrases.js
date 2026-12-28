// Observation icons depict the evidence. Only the proposed item and the
// basket report use item icons. Both items fit in the same 24 by 24 box.
const apple=x=>'M'+x+' 9c-8-4-4 12 0 9 4 3 8-13 0-9q0-3 3-4';
const water=x=>'M'+x+' 5q-8 11 0 13 8-2 0-13Z';
const pillow=x=>'M'+(x-4)+' 9q-1-4 2-2h4q3-2 2 2v6q1 4-2 2h-4q-3 2-2-2Z';
const umbrella=x=>'M'+(x-5)+' 12a5 5 0 0 1 10 0h-10Zm5 0v5q0 4-3 1';
const eye='M2 12q6-9 12 0-6 9-12 0ZM10 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0';
const basket='M2 10h12l-2 9H4ZM4 10l4-5 4 5M6 13h4';
const star='M8 5l2 4 4 1-3 3 1 5-4-2-4 2 1-5-3-3 4-1Z';
const ask='M16 8a3 3 0 1 1 4.5 2.6L19 12v1M19 17h.01';
const think='M15 10q-2-5 3-4 5-1 4 4 0 4-5 3-3 1-2-3ZM16 16h.01M14 19h.01';
const check='M16 12l2 2 4-5';

export function leafPhrases(line){
    return {
        fFind:line('23-01','What did you notice?','你注意到了什么？','何か気づいた？','뭐가 눈에 띄었어?',eye+ask),
        fWant:line('23-02','What does it need?','它需要什么？','何が必要かな？','뭐가 필요할까?',
            'M8 17C-4 9 5 5 8 10c3-5 12-1 0 7Z'+ask),
        fWhy:line('23-03','What makes you think so?','你为什么这么想？','どうしてそう思うの？','왜 그렇게 생각해?',
            'M3 11Q0 5 6 5q6-3 7 3 3 6-4 6-6 2-6-3ZM6 17h.01M4 20h.01'+ask),
        fInside:line('23-04',"What's in the basket?",'篮子里有什么？','かごの中に何がある？','바구니에 뭐가 있어?',basket+ask),
        fSee0:line('23-05','Its tummy is rumbling.','它的肚子咕噜噜直响。','おなかがぐうぐう鳴ってるよ。','배에서 꼬르륵 소리가 나.',
            'M12 3a9 9 0 1 0 9 9M5 12h3l2-4 3 8 2-4h2M16 7l3-3M18 9l4-1'),
        fSee1:line('23-06',"It's eating crumbs.",'它在捡面包屑吃。','パンくずを拾って食べてるよ。','빵 부스러기를 주워 먹고 있어.',
            'M3 8Q0 3 8 3t5 5v8H3ZM6 8h1M10 11h.01M17 13l2-1 1 2-2 1ZM13 20h1M20 19h1'),
        fSee2:line('23-07','Its lunch box is empty.','它的饭盒空了。','お弁当箱が空っぽだよ。','도시락이 비었어.',
            'M4 11V6q0-2 2-2h12q2 0 2 2v5ZM2 14h20l-2 6H4Z'),
        fSee3:line('23-08',"It's holding up an empty cup.",'它举着空杯子。','空のコップを掲げてるよ。','빈 컵을 들고 있어.',
            'M4 9h12l-2 12H6ZM16 10h2q7 0 2 6h-5M10 6V2M6 5 4 3M14 5l2-2'),
        fSee4:line('23-09','Its lips look dry.','它的嘴唇都干了。','くちびるが乾いてるね。','입술이 말랐어.',
            'M2 13l7-5 3 2 3-2 7 5Q12 24 2 13ZM2 13h20M9 13l2 3-1 2M16 9l-1 3'),
        fSee5:line('23-10',"It's down to one last drop.",'它只剩最后一滴能喝了。','もうあと一滴しかないよ。','마지막 한 방울만 남았어.',
            'M3 3h12l-2 11H5ZM9 7q-3 5 0 5 3 0 0-5ZM16 21h6M19 21v-9l-2 2'),
        fSee6:line('23-11','It let out a big yawn.','它打了个大哈欠。','大きなあくびをしたよ。','하품을 크게 했어.',
            'M3 6q3 4 6 0M15 6q3 4 6 0M16 16a4 5 0 1 1-8 0 4 5 0 1 1 8 0'),
        fSee7:line('23-12',"It's asleep, hugging its tail.",'它抱着尾巴打盹。','しっぽを抱いて眠ってるよ。','꼬리를 안고 졸고 있어.',
            'M11 7a7 7 0 1 0 7 7q5 0 3 4-3 6-14 2M7 12q2 2 4 0M15 4h6l-6 5h6'),
        fSee8:line('23-13',"It can't keep its eyes open.",'它困得眼睛都睁不开了。','眠くて目が開かないみたい。','졸려서 눈을 못 떠.',
            'M2 10q4 6 8 0M14 10q4 6 8 0M4 13l-1 2M7 13v2M17 13v2M20 13l1 2'),
        fSee9:line('23-14','Rain is hitting its ears.','雨点啪嗒啪嗒打在耳朵上。','耳に雨がぽつぽつ当たってるよ。','귀에 빗방울이 톡톡 떨어져.',
            'M4 3v3M12 5v3M20 3v3M5 17c-7-5 2-11 3-5h8c1-6 10 0 3 5q0 4-7 4t-7-4Z'),
        fSee10:line('23-15','Rain drips through its leaf.','它头顶的叶子在漏雨。','頭の上の葉っぱから雨が漏れてるよ。','머리 위 나뭇잎에서 비가 새.',
            'M3 12Q6 0 21 4 18 17 3 12ZM2 14 16 7M14 16q-5 6 0 6 5 0 0-6Z'),
        fSee11:line('23-16',"It's dodging raindrops.",'它跳来跳去躲雨点。','ぴょんぴょん跳ねて雨をよけてるよ。','깡충깡충 뛰며 비를 피해.',
            'M4 5l-2 4M12 2l-2 4M21 4l-2 4M3 20q4-16 9 0 5-16 9 0M16 19l5 1 1-5'),
        fNeed0:line('23-17','I think it needs an apple.','我觉得它需要一个苹果。','りんごが欲しいんだと思う。','사과가 필요한 것 같아.',apple(7)+think),
        fNeed1:line('23-18','I think it needs water.','我觉得它需要水。','水が欲しいんだと思う。','물이 필요한 것 같아.',water(7)+think),
        fNeed2:line('23-19','I think it needs a pillow.','我觉得它需要一个枕头。','枕が欲しいんだと思う。','베개가 필요한 것 같아.',pillow(7)+think),
        fNeed3:line('23-20','I think it needs an umbrella.','我觉得它需要一把伞。','傘が欲しいんだと思う。','우산이 필요한 것 같아.',umbrella(7)+think),
        fBag0:line('23-21','An apple and water.','有苹果和水。','りんごと水だよ。','사과랑 물이 있어.',apple(6)+water(17)),
        fBag1:line('23-22','An apple and a pillow.','有苹果和枕头。','りんごと枕だよ。','사과랑 베개가 있어.',apple(6)+pillow(17)),
        fBag2:line('23-23','An apple and an umbrella.','有苹果和伞。','りんごと傘だよ。','사과랑 우산이 있어.',apple(6)+umbrella(17)),
        fBag3:line('23-24','Water and a pillow.','有水和枕头。','水と枕だよ。','물이랑 베개가 있어.',water(6)+pillow(17)),
        fBag4:line('23-25','Water and an umbrella.','有水和伞。','水と傘だよ。','물이랑 우산이 있어.',water(6)+umbrella(17)),
        fBag5:line('23-26','A pillow and an umbrella.','有枕头和伞。','枕と傘だよ。','베개랑 우산이 있어.',pillow(6)+umbrella(17)),
        fWhere:line('23-27','Where will it land?','星星会落在哪儿？','星はどこに落ちるかな？','별이 어디에 내릴까?',star+'M3 20h10'+ask),
        fStay:line('23-28','The basket has it.','篮子里就有。','かごに入ってるよ。','바구니에 있어.',basket+'M16 9v6M21 9v6M16 18h5'),
        fFly:line('23-29','One more pass!','再传一次！','もう一回パス！','한 번 더 넘겨!',star+'M22 14q-3-9-6 0M16 14h.01M19 16h.01'),
        fAgain:line('23-30','Can I look again?','我能再看一眼吗？','もう一度見てもいい？','한 번 더 봐도 돼?',eye+'M16 12a3 3 0 1 1 1 3M16 9v3h3'),
        fSure:line('23-31','Go ahead.','看吧。','いいよ。','그래, 봐.',eye+check),
        fTry:line('23-32',"Let's check.",'一起看看吧。','一緒に確かめよう。','같이 확인해 보자.',basket+check),
        fNew:line('23-33','Who might we meet next time?','下次会遇见谁呀？','今度は誰に会えるかな？','다음엔 누굴 만날까?',
            'M8 10a3 3 0 1 0 0-6 3 3 0 1 0 0 6ZM2 20q0-7 6-7t6 7Z'+ask),
    };
}
