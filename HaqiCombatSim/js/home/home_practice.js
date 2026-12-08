import {homeItemLanguage} from '../home_language_core.js';
import {languageTreeContext} from '../learning/language_tree_capture.js';
import {loadWordLexicon} from '../learning/word_lexicon.js';
import {matchWordText} from '../word_lexicon_core.js';
import {recordWordPractice} from '../learning/language_course.js';
export async function recordHomePractice({id,input,item,language,at,source='home'},valid=()=>true){
 const context=languageTreeContext();if(!context?.key)return false;
 const same=()=>{const current=languageTreeContext();return valid()&&current?.key===context.key&&current?.epoch===context.epoch;};
 const index=await loadWordLexicon(language);if(!same())return false;
 const words=item.practiceWords?.[language]||matchWordText(index,homeItemLanguage(item,language)).map(w=>w.id);
 try{await recordWordPractice({id,input,words,language,at,source},same);}
 catch(error){if(!same())return false;throw error;}
 return true;
}
