/**
 * Sur un téléphone lent, un bouton se voit une à deux secondes avant de répondre : le toucher était perdu, il fallait
 * recommencer. Ce petit script, lu avant tout le reste, retient le bouton touché trop tôt et le presse dès qu'il répond.
 * Une page se réveille morceau par morceau : on attend donc CE bouton, reconnu à la marque que React pose sur ce qu'il anime.
 * Si React l'a pris lui-même pendant le toucher, la marque est déjà là au retour de l'événement : il n'est pas pressé deux fois.
 * Les liens et les formulaires n'en ont pas besoin : le navigateur les suit déjà seul.
 */
const RETENIR = `(function(){
var dernier=null,vivant=function(b){return Object.keys(b).some(function(k){return k.indexOf("__reactProps")===0})};
document.addEventListener("click",function(e){var c=e.target,b=c&&c.closest?c.closest('button[type="button"]'):null;dernier=b&&e.isTrusted&&!vivant(b)?b:null},true);
window.addEventListener("click",function(){var b=dernier,fin=Date.now()+15000;if(!b||vivant(b))return;
(function guetter(){if(b!==dernier||!b.isConnected||Date.now()>fin)return;if(!vivant(b))return setTimeout(guetter,40);setTimeout(function(){if(b===dernier){dernier=null;b.click()}},40)})()})
})()`;

export const ToucherTot = () => <script dangerouslySetInnerHTML={{ __html: RETENIR }} />;
