import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateLanguageCourses,completeCourseStep,coursePosition,courseAcceptedAnswer} from '../js/language_course_core.js';
import {buildWordIndex,parseWordLexicon,seedWordLexicon,canonicalWord} from '../js/word_lexicon_core.js';
import {emptyLanguageTree} from '../js/language_tree_core.js';
import {languageQuestRows,recommendedLanguageQuest} from '../js/language_quest_core.js';
const data=JSON.parse(fs.readFileSync(new URL('../data/adventure/island-language-courses.json',import.meta.url),'utf8'));
const index=buildWordIndex(parseWordLexicon(fs.readFileSync(new URL('../data/adventure/locale/word_en.txt',import.meta.url),'utf8'),'en'));
const course=data.courses.find(c=>c.id==='en-fire-03');

test('color questions accept direct descriptions without requiring an unrelated please',()=>{
    validateLanguageCourses(data,{en:index});
    for(const [offset,color] of [[0,'black'],[2,'grey'],[4,'brown']]){
        const step=course.steps[offset];
        for(const spelling of color==='grey'?['grey','gray']:[color]){
            for(const answer of [spelling,`It is ${spelling}.`,`It's ${spelling}.`]){
                const state=emptyLanguageTree();seedWordLexicon(state,index);
                state.courses={[course.id]:{scene:{version:1,next:offset}}};
                const event={id:`color-${offset}`,at:100+offset,input:'text',interaction:{...step.interaction,zone:'fire',distance:20}};
                assert.ok(courseAcceptedAnswer(step,answer),answer);
                assert.ok(completeCourseStep(state,course,step.id,answer,event,index),answer);
                assert.equal(coursePosition(state,course),offset+1);
                assert.equal(state.words[color].practiceCount,1);
                assert.equal(completeCourseStep(state,course,step.id,answer,event,index),false);
            }
        }
        for(const answer of ['It is green.','Please.','It is not '+color+'.','I do not know.']){
            assert.equal(courseAcceptedAnswer(step,answer),null,answer);
        }
    }
});

test('faraway friend invitation needs the actual speaker and counts each explicit target only after a valid reply',()=>{
    validateLanguageCourses(data,{en:index});assert.equal(canonicalWord(index,'gray'),'grey');
    const state=emptyLanguageTree();seedWordLexicon(state,index);
    state.courses={'en-hanzi-01':{scene:{version:1,next:2}},'en-hanzi-02':{scene:{version:1,next:3}}};const counts=new Map();
    for(const [i,step] of course.steps.entries()){
        const event={id:`faraway-friend-${i}`,at:100+i,input:'text',interaction:{...step.interaction,zone:'fire',distance:20}};
        for(const bad of [{...event,interaction:{...event.interaction,id:0}},{...event,interaction:{...event.interaction,zone:'town'}},{...event,interaction:{...event.interaction,distance:999}}])assert.equal(completeCourseStep(state,course,step.id,step.answer,bad,index),false);
        assert.equal(completeCourseStep(state,course,step.id,'Eight cups.',event,index),false);
        assert.equal(coursePosition(state,course),i);
        const answer=step.alternatives?.[0].answer||step.answer;
        assert.ok(completeCourseStep(state,course,step.id,answer,event,index));
        assert.equal(completeCourseStep(state,course,step.id,answer,event,index),false);
        for(const word of step.words){const id=canonicalWord(index,word);counts.set(id,(counts.get(id)||0)+1);assert.equal(state.words[id].practiceCount,counts.get(id),word);}
    }
    assert.equal(coursePosition(state,course),6);
    assert.equal(state.courses['en-hanzi-01'].scene.next,2);assert.equal(state.courses['en-hanzi-02'].scene.next,3);assert.equal(state.words.black.practiceCount,1);assert.equal(state.words.fire.practiceCount,1);
    assert.equal(Object.keys(state.practiceReceipts).length,6);
    assert.equal(canonicalWord(index,'people'),canonicalWord(index,'person'));
});

test('the active faraway friend story remains tracked ahead of an unstarted story on the same island',()=>{
    const state=emptyLanguageTree(),save={zone:'fire',languageLearning:{enabled:true,target:'en'}},content={};
    state.courses={[course.id]:{acceptedAt:10,scene:{version:1,next:0}}};
    const recommend=()=>recommendedLanguageQuest(save,content,languageQuestRows(data,state,'en'));
    assert.equal(recommend().courseId,course.id);
    state.courses[course.id].scene.next=3;assert.equal(recommend().courseId,course.id);
    save.languageLearning.target='ja';assert.equal(recommend(),null);
    save.languageLearning.target='en';assert.equal(recommend().next,3);
    state.courses[course.id].scene.next=6;assert.equal(recommend().courseId,'en-fire-01');
});
