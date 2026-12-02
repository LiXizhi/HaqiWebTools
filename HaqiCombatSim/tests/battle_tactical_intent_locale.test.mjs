import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {createTacticsChallenge} from '../js/tactics_challenge_core.js';
import {playPveRound} from '../js/combat_pve_core.js';
import {parseLocaleFile} from '../js/locale_core.js';
import {setTranslator} from '../js/locale_runtime.js';
import {describeIntent, preparedHitDetail, counterReadyText} from '../js/views/adventure/view_tactical_intents.js';
import {tacticalDetailText, tacticalActionText} from '../js/adventure/presenters/tactical_intent_text.js';

const read=file=>JSON.parse(fs.readFileSync(new URL('../data/'+file,import.meta.url)));
const {content,dataset}=installExpansion(...['adventure/chapter.json','adventure/combat.json','adventure/pets.json',
    'adventure/shop-candidates.json','kids/cards.json','kids/charms.json'].map(read));
const translate=(locale,run)=>{
    const dictionary=parseLocaleFile(fs.readFileSync(new URL(`../data/adventure/locale/${locale}.txt`,import.meta.url),'utf8'));
    setTranslator(source=>dictionary[source]||source,locale);
    try {run();} finally {setTranslator(null);}
};

test('real challenge previews translate numeric detail and counter guidance without changing scheduled actions',()=>{
    const snapshots=[];
    for(const id of ['normal','elite','boss']){
        const battle=createTacticsChallenge(dataset,content,{id,seed:17});
        for(let turn=0;turn<10&&!battle.finished;turn++){
            snapshots.push(JSON.parse(JSON.stringify(battle)));
            playPveRound(battle,{pass:true});
        }
    }
    assert.ok(snapshots.length>=9);
    for(const battle of snapshots){
        const copy=structuredClone(battle);
        for(const row of [...battle.tacticalEncounter.intents,...battle.tacticalEncounter.queued]){
            assert.equal(tacticalDetailText(row.effectDetail),row.effectDetail||'');
            assert.equal(tacticalDetailText(row.counter),row.counter||'');
            for(const locale of ['en','ja','ko'])translate(locale,()=>{
                const detail=tacticalDetailText(row.effectDetail),counter=tacticalDetailText(row.counter);
                assert.doesNotMatch(detail,/\{\w+\}/);
                assert.doesNotMatch(counter,/\{\w+\}/);
                assert.deepEqual(detail.match(/[-+]?\d+(?:\.\d+)?/g), (row.effectDetail||'').match(/[-+]?\d+(?:\.\d+)?/g));
                if(locale==='en'){
                    assert.doesNotMatch(detail,/基础值|命中率|即时|持续|受伤|匹配|蓄力|实际|护盾|虚弱/);
                    assert.doesNotMatch(counter,/[\u4e00-\u9fff]/);
                    assert.doesNotMatch(describeIntent(battle,row,true),/蓄力|重击|攻击|恢复|等待|守护|群攻|持续|目标已倒下/);
                    assert.doesNotMatch(preparedHitDetail(battle,row),/[\u4e00-\u9fff]/);
                }
            });
        }
        assert.deepEqual(battle,copy);
    }
});

test('challenge counter display preserves live target names, literal replacement characters and exact bonus',()=>{
    const battle=createTacticsChallenge(dataset,content,{id:'normal',seed:17});
    const hero=battle.sides.near[0],ally={...hero,id:'ally',name:'Friend_$&_$$_$`'};
    const rules=battle.resolved.tacticalEncounter;
    hero.charms=[rules.counterCharms[hero.school]];ally.charms=[...hero.charms];
    battle.sides.near.push(ally);
    assert.match(counterReadyText(battle),/你的|你、Friend_/);
    translate('en',()=>{
        const text=counterReadyText(battle);
        assert.ok(text.includes(ally.name));
        assert.ok(text.includes(`+${rules.counterBoost}%`));
        assert.doesNotMatch(text,/[\u4e00-\u9fff]|\{\w+\}/);
        for(const action of ['攻击','恢复','等待','蓄力','蓄力并上盾','守护','治疗','全体虚弱','破盾','群攻','重击','集火'])
            assert.doesNotMatch(tacticalActionText(action),/[\u4e00-\u9fff]/);
    });
});
