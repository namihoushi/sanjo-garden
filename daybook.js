// One page per JST evening. Prose never feeds back into world facts.
(function(root){
'use strict';
  const Keepsakes=typeof module!=='undefined'?require('./keepsakes.js'):root.SanjoKeepsakes;
  const Inner=typeof module!=='undefined'?require('./inner-life.js'):root.SanjoInner;
  const Daily=typeof module!=='undefined'?require('./everyday.js'):root.SanjoEveryday;
const writers=['尊氏','直义'];
// A heading travels with its observation. Only observations available to this
// writer can enter the day's selection. Separate arrays keep voices distinct.
const leaves={
 breakfast:['朝膳/捧起饭碗，忽然想起梦里也在用饭。倒吃了两顿。|一箸/早起第一口饭，嚼得慢，竟有栗子的甜味。|白气/热汤的白气往脸上扑，眼前的小院便起了雾。','第一口/早膳时先饮汤，才知道自己已渴了好一会儿。|汤碗/碗口薄，汤沿着碗边先凉。先从这里喝。|箸/晨起手指还僵，拿起箸来才灵便。'],
 supper:['夕膳/饭将尽时，那一点锅底香才肯出来。|漆碗/碗里的天光一晃，竟让我一口喝了。|余香/饭后嘴里还有点甜，且不急着喝茶。','膳后/用饭时想通一件事。待放下箸，觉得还有两处不妥。|末箸/留到最后的一口，往往是最先看中的。|空碗/食毕见碗底细纹，原来漆下的木理依然看得出。'],
 nap:['午梦/梦见有人在远处叫我。睁开眼，原来头还枕在自己的肩上。|一盹/闭眼只想歇一歇。梦里倒走了许多路。|醒来/睡醒的那一刻，竟忘了今日是今日。','昼寝/本来只想闭目片刻。既已睡着，片刻之说便无从考证。|梦中/梦里有一段极通顺的文章，醒来只记得末尾一个也字。|短眠/廊下午睡，醒来心中所思，仍是睡前那一句。'],
 tea:[
 '盏底/喜欢茶将尽时的颜色。端起来浅，放下去又深了。|烫/两手捧茶，左右手竟有一个先嫌烫。|水纹/一口茶下去，碗里还晃着好几圈。|青/若拿茶色去画山，远山须多添几勺水。|白气/吹开茶烟，恰好给鼻子留一条路。|两手/一碗茶，手暖得比肚子早。|余味/咽下去略等一等，还有一口甜的。|圆/茶面上那一圈亮边，缺处正在我嘴边。',
 '次第/茶凉了些，反而尝得出苦尽处的甘味。|斟酌/注茶将满便须两手。少注一指，省事许多。|持盏/茶盏转了半周，才觉手指总在同一处落下。|一口/喝茶时想到一个极好的譬喻。茶尽，譬喻亦尽。|水痕/盏内茶痕有浅深。若果真能据此数出喝了几口，倒也有趣。|等/候茶稍凉的工夫，正好把一件事从头想过。|茶色/茶的浓淡，单凭颜色竟不大判得准。|习惯/饮茶先闻香。今日才留意到自己有这一步。'],
 rest:[
 '借枕/自己的胳膊，枕久了也会有怨言。|廊板/坐得久了，木头也有了人的暖气。|偷闲/本想略坐。略字可伸可缩，极好。|膝头/两膝头恰似一对山，袖子往上一搭便起了云。|伸腰/伸一个长长的懒腰，竟伸出一声来。|一方/今日只爱身下这一小方地方。|袖/袖口翻出来的一道折痕，活像一尾小鱼。',
 '无事/坐下以前，觉得还有三四件事。坐定以后，只剩一件。|倚柱/柱子原来并不平。背比手先知道。|安坐/静坐之难，在于忽然很想挪一挪腿。|长短/不知坐了多久。若说只一会儿，腿大概不肯作证。|木理/廊板木理至节处绕开，两边又合在一处。|空白/独坐时想到，日子若填得太满，偶得一念也无处安放。|闲/今日于闲字，颇有心得。写到此处，又觉得多事。'],
 look:[
 '借景/两只手拢成一个小窗看庭里，怎么挪都有好景。|庭石/看庭中那块石头，总觉得它正要转身。|远近/把一片叶子看得极大，后头的山就小下去。|一角/今日庭里好看的地方，偏在柱子挡着的那一角。|浓淡/树下有多少种青，数到后来眼睛也绿了。|画幅/若把庭院画成横卷，我要从最空的地方画起。|枝/有一枝横出去老远。真舍不得把它画短了。',
 '庭前/庭中两株树，从廊下看枝条相交。换个方向想，或许隔得很远。|隙/看树时试着只看枝间的空隙。比看枝条费眼。|界/檐下与庭中究竟从哪里分开？一叶横陈，便占了两处。|高下/庭石各有高下，最矮的一块倒最先入眼。|数叶/数到一半，已分不清哪一片数过。好在无人问我。|留地/庭里空着的地方，想来也是费了一番心思才留下的。|方向/日日看同一处，偶然侧首，才觉向来少看了半边。'],
 listen:[
 '水声/闭上眼听溪水，满耳都是小石头碰杯。|曲/水到弯处，声音先拐过去了。|入耳/听溪时走了神，回过神来，那一声竟还接得上。|响/水在石缝里说话，听来很急。出了石缝便笑。|画水/若要把溪声画出来，纸得先揉一揉。|低处/水声里有个极低的音，须把别的声响都让过去才听得见。',
 '两声/溪流一片声，细听有两处互不相让。|水势/仅凭响声猜水深，大约要猜错。石缝窄处尤其响。|间歇/听水，留心两响之间的空处。到底没等到全静的一刻。|岸/溪声近在耳边时，倒难说出它从何处起。|急缓/人常说水急。今日听来，急的只是几处。|杂音/听溪久了，连自己的呼吸都算进水声里。'],
 'pine-watch':[
 '松针/松针长得这样细，合在一起却能遮住半边天。|仰首/去松径看鸟，脖子比眼睛先倦了。|松影/树梢若有一笔画坏，添只鸟上去可好？|回头/松径回头望去，竟像另一条路。|老松/喜欢松干那身鳞甲。画龙时倒可借它一用。|高枝/若我是鸟，必挑最末一枝，好荡得远。',
 '松径/行至曲处，才想起一路都仰着头看。|步幅/上松径的步子自然比下来时短。想数一数，步子便乱了。|树顶/寻鸟时只顾树顶，想必漏看了不少低枝。|针叶/松针相聚处似一柄小扇。远看全然不同。|转折/松径的弯，从下面望上去比身在其中时小得多。|看鸟/若专候鸟来，枝叶稍动便以为是鸟。眼睛也会迎合人意。'],
 incense:[
 '一炷/合掌时，掌心里还空着一点。香气也进得来么？|烟/佛前香烟打了一个结，转眼自己解开了。|衣/若能把香气也画进地藏的衣纹里。|低头/佛前低下头去，心里忽然很宽。|愿/焚香时想起许多面孔。有的已叫不出名字。|香灰/香灰弯下腰来，倒像也在礼佛。',
 '焚香/香烟有形，香气无形。移开目光，仍知道香在燃。|合掌/合掌时念头纷至。连想叫它们停下的，也算一个。|所愿/佛前所愿，若逐一写下，大约有几件彼此相妨。|静/小堂里听得见衣袖相擦。往日也该有此声。|一念/焚香时想到的事，到底该放下，还是该记住？|香尽/香有尽时，余香何时尽，难定。'],
 hearth:[
 '火色/火心里竟有这样冷的一点青。|山火/炉中几块炭，俨然一座夜山，山腰还有人家。|烘手/把手翻来覆去地烤，两面都要照顾到。|炭/炭火红到好处，真想夹一块来作印泥。',
 '炉边/坐近一寸嫌热，退开一寸又舍不得。|炭灰/灰底下的火比看上去耐久。|手背/向火久了，手心手背竟像过着两个节气。|火候/火色暗下去以后，暖意倒还足。'],
 jizo:['衣纹/想给地藏画一身极软的衣裳，叫风也不忍拉扯。|眉/地藏的眉梢，往下一分是悲，往上一分便像要笑。|手掌/画佛的手，自己的手也不觉跟着摆了起来。|墨/地藏衣上最浓的一笔，倒衬得脸很亮。|圆光/想画一个圆，手腕须比心里更有把握。|笑意/地藏若笑出声来，想来也是极轻的。|脚边/给地藏脚边留些空地。总有人要来坐一坐。|小像/像画得越小，眉眼越不肯听我使唤。'],
 stones:['掌中/溪石最可爱的地方，眼睛看不见，握一握便知道了。|挑石/圆得太周正的石头，倒少了一点意思。|石色/水底的石头各自藏着一层颜色。|卵/若溪石会孵出什么来，大约是小山。|轻重/想挑块趁手的石头。手也怪挑剔。|水磨/溪流有好耐性，磨这一角不知磨了几年。|石纹/石头上细细一道白，倒比溪水更像溪水。|一握/我爱稍扁的圆石，拇指正好搁上去。'],
 birds:['候鸟/留心听鸟，先听见自己肚子响。|空枝/画鸟最难的，兴许是画它飞走以后那根枝条。|羽/一只小鸟翅上能藏多少根笔？|鸟声/等鸟叫时，耳朵恨不得搬到树上去。|巢/若给我一把草，我可编不出个能睡人的窝。|飞/想画鸟将飞未飞。先须画好两只脚。|翅/鸟收翅时，把好大一片天折小了。|枝头/总想试试从鸟站的地方看我们这屋子。'],
 reading:[null,'句读/一处断句移了两个字，先前觉得古怪的地方忽然通了。|异议/读至不合意处，忍不住替著书人再想一层。竟替他说服了自己。|重读/同一句读了三遍。头一遍懂得最多，第三遍最少。|卷端/翻卷时一心要找的那句话，竟说不出原文一个字。|旁证/书里一句「皆如此」。只消找出一例不如此，便有得商量。|末字/读一长句，意思全落在最后一字。难为它。|缓读/读慢一点，才看出上下两句之间省去了多少话。|存疑/这一段若删去，文意似更顺。也许该多读的恰是这一段。'],
 sutra:[null,'抄经/抄经时最怕自以为记得下文。|行间/两行之间须留多少空白，写到第三行方才明白。|一画/心里已经念到下一句，笔下的一画还没有收好。|墨色/抄经用墨，浓了滞笔，淡了又怕日后难辨。|手习/经中重出的字，手上每回都另有主张。|起笔/开卷先敛息。笔锋落下，才觉肩头使了多余的力。|经卷/一字一字写过去，才知道平日诵得多快。|纸背/下笔轻重，翻过纸来看最分明。'],
 flowers:[null,'山茶/记山茶的变化，须认准同一枝。否则多半是在记两枝的分别。|叶背/山茶叶翻过来，叶脉比正面清楚。|候花/草木的迟早，总是人先定下一个日子才有的。|相邻/挨着的两枝，一枝向外，一枝向内。所得日光想必不同。|花期/若只记初开，岂不漏掉了此前最长的一段？|新旧/看山茶，老叶也值得记上一笔。|枝端/枝条的长短好比，今日比昨日长了多少却难说。|物候/一株山茶的事，且只记在这一株名下。'],
 stream:[null,'低石/要记水位，先得选一块不会动的石头。|深浅/望得见底，未必浅。溪中石纹尤其容易骗人。|上游/只看眼前一段水，很难断定上游的情形。|分流/水分成两股，过石又合。哪一股才算正流？|水面/看水面宜低头，看水势却须望远。|岸线/岸边湿痕与眼下的水面，分明是两个时辰的事。|标记/若以岸草为记，草也要长。|溪石/绕石处的水，贴岸一边慢些。改日换一处再看。'],
 sleep:['团/猫睡圆了，头尾接缝处还露出一只耳朵。|好梦/看猫睡，我也替它把眼睛闭了一会儿。|猫枕/猫把下巴搁在自己身上。出门便带着枕头。','睡相/猫眠时耳朵仍有所司。|猫席/猫睡下去只占一小团，留给它的地方总嫌太大。|守静/看猫安睡，自己落脚也轻了。'],
 stretch:['长猫/猫伸腰的时候，原来还有半只藏在里头。|弓/猫背弓起，若配一枝箭，能射到哪儿去？','伸腰/猫起身先伸前足，后足另有安排。|尺寸/若要量猫身长，须先议定在它伸腰之前还是之后。'],
 watch:['眼/猫望着一处，我也望。竟像是我看得较认真。|同看/猫这样看下去，空处也要看出东西来了。','所见/循猫的目光看去，所得未必与猫相同。|专心/猫凝望时，颇有读难句的样子。'],
 near:['相伴/猫挨得近。都是毛，暖和。|让座/猫一来，膝上便像备好了一张席。','近座/猫肯挨近来，正好省去招呼。|来客/猫在近旁，凡事只得少动一只手。'],
 'stone-paper':[null,'镇纸/把兄上拾来的圆石移到案头。压得住卷角，又不伤纸。'],
 'hang-painting':['安顿/地藏终于有了自己的地方。挂好了看，倒像我们来借住。','挂画/和兄上挪了几回画。人坐下来看，原先的高低便不合适。'],
 'cat-watch':['落叶/猫扑出去，鸟好端端的，倒是一片叶子遭了殃。','失算/我与兄上都朝松枝上看，猫扑的却是落叶。'],
 'path-meeting':['转弯/松径拐个弯，捡到一个直义。','同行/各自上山，在弯处遇着兄上。余下一段同走。'],
 'tea-together':['同饮/和直义各饮一盏。茶烟升上去，倒合成一处。','双盏/与兄上同饮。碗放在一处，听得出两声轻重。'],
 'incense-together':['并坐/与直义并坐佛前。闭着眼也知道身边有他。','同礼/与兄上同在佛前。各有所念，未曾问他。'],
 'listen-together':['同听/两个脑袋凑在溪边，任水说话。','溪畔/同兄上听水。两人听到的大约各有不同。'],
 'pine-watch-together':['并肩/同直义走松径，两个人一道仰头，想来好笑。','同路/与兄上沿松径走了一程。看树梢时，两人脚下都慢了。'],
 clear:['晴/天一放晴，眼睛便想往远处跑。|天青/今日这点青，添一滴墨便坏了。','晴日/晴天望远，常把路程估得短了。|光/天光足，纸上的细毛也看得分明。'],
 rain:['檐雨/今日的雨，想来很会弹琵琶。|湿墨/雨天的山，拿湿笔拖一下就成。','雨脚/雨声忽密，未必雨大，也可能是风转了。|檐滴/屋外的雨有疏密，檐下却自有一套时辰。'],
 cloudy:['云/今日的天，宜拿旧纸来画。|淡/云把山的棱角都摸软了。','阴天/云下无强光，看细处反觉安稳。|辨色/云厚时，青黑两色尤难分。'],
 snow:['白/雪一来，画山省去好些笔墨。|雪/天上落下来的，竟能把地面抬高。','雪日/雪深几分，要看在何处量。|白纸/雪天看纸，才知纸色偏黄。']
};
const day=86400000;
// Follow a single project's actual steps, even across interruptions. A new
// cycle can have a different concern. No second-hand knowledge of the other desk.
const paths={
 jizo:[
 ['赤足/这回想画一尊走了远路的地藏。脚底须有一点灰。','立像/轮廓已有了。脚下若添一片石，便有了歇脚处。','下摆/衣裾往上收一收，好叫他过浅水。','行脚/收了笔。地藏却像是才要走。'],
 ['怀中/不知地藏抱过小儿没有。想给他空出一只手。','屈肘/今日只勾出个大概，弯着的臂里倒已像有了分量。','袖褶/衣袖在肘弯里攒成一团。小儿可枕。','空处/画成。臂弯里一个人也不添，谁来都坐得下。']],
 reading:[
 ['卷首/开卷见一「或」字。且看后文能不能把这份迟疑说清。','两说/顺着上回的疑处往下读，两说竟各有来历。','偏心/再读，发觉自己先入为主，替其中一说找了好些理由。','卷末/一卷已毕。开头那个「或」字，还是留着的好。'],
 ['试读/开卷，姑且遮住注文，先看自己能懂几分。','自解/今日对照注文。大处相近，唯有一字，我作动词解。','旁通/下文又见此字。照我的读法，前后倒能相应。','阖卷/读完这一卷，仍不敢说注错。下回不妨先读注，看看有何分别。']],
 stones:[
 ['寻石/想寻一块正好填满手心的石头。须有一点凹处。','拇指/溪边大小差不多的石头，拇指一按就分出好歹来了。','得石/挑定了。搁在掌心里，像手自己长出的一块骨头。'],
 ['白线/今日想寻一块有白纹的圆石。最好像条河。','石中水/拣石的时候只顾看纹，险些忘了还须是圆的。','带归/选中一块。溪水搬不动，石头倒好拿。']],
 sutra:[['研墨/展经研墨。想试试这一卷从头至尾，字可否一般大。','小字/抄了数行，逢笔画繁处，字便悄悄大了起来。','收经/卷已收好。大小尚有出入，行气倒比强求齐整时好。']],
 stream:[['溪岸/今日看溪，想找一处站定了便能望见两岸的地方。','两岸/今日两处水流都看了。若只看近岸，险些把缓流当作全溪的样子。','水记/把两处水势分开记下，旁边空出一行，待水涨后再比。']],
 flowers:[['认枝/看山茶，姑以分杈处作记，往后只比这一枝。','枝梢/今日看花苞所在，才觉认枝仍嫌粗略，还须分向阳背阴。','再看/又去看山茶。如今闭上眼睛，也能想起那一处分杈。','花录/这一回的山茶小记写毕。图比文字省事，枝旁只须记日。']],
 birds:[['耳朵/今日候鸟，只许自己用耳朵，先别抬头。','抬头/看鸟时还是忍不住抬了头。脖子到底不听耳朵的话。','鸟事/安安静静看了半晌。想做一回鸟，看看底下的人有什么趣味。']]
};
function progress(book,draft,h){
  book.threads ||= {};
  draft.progress ||= {};
  for(const row of h.recent){
    if(row.date!==draft.date||!Object.hasOwn(paths,row.id))continue;
    const who=row.participants[0],id=row.id, variants=paths[id];
    const step=row.done?variants[0].length:h.active[who]?.id===id?h.active[who].n:h.paused[id]?.n;
    const count=h.counts[id];
    if(!step||!count)continue;
    if(step===1){
      const cycle=Math.floor((count-1)/variants[0].length);
      book.threads[id]={variant:cycle%variants.length,previous:count-1};
    }
    const thread=book.threads[id];
    if(thread?.previous!==count-1)continue;
    thread.previous=count;
    draft.progress[who]={id,text:variants[thread.variant][step-1],step};
    if(row.done)delete book.threads[id];
  }
}
// Some observations invite a second thought on the same subject.
const after={
 tea:['还想画只空盏。画得好，叫人一看就想讨茶。|想来好茶也得有人肯慢慢喝才好。','下回试试闭目饮一口。|若为一盏茶写个规矩，第一条大概是莫叫它等人。'],
 rest:['肯这样坐上一整天，也是本事。|坐到后来，连影子也懒得挪。','若问我这片刻有何用处，恐怕须等忙起来才知道。|这一段工夫，且不作他用。'],
 look:['画在扇子上，开合一次，就能把小院收进袖里一次。|明日想从猫那么高的地方再看一回。','明日换一根柱子旁坐。|若照记忆画个小图，哪一处会错得最远？'],
 listen:['夜里若梦见水，兴许也带着这点声音。|好拿来伴一支没词的歌。','下回背向溪流，试试还能否听出方向。|要将所闻记在纸上，竟比记水色还难。'],
 'pine-watch':['哪日不走了，坐到松树忘了我才好。|树下藏我一个，大约还有余地。','下回带着这个念头再走一遍，恐怕又是另一番光景。|路短，好在不必赶。'],
 incense:['说起来，佛前有些念头倒很像小孩子。|愿夜里赶路的人也有个歇脚处。','念头既起，便让它过去。|出了小堂，倒还想在门前立一会儿。'],
 hearth:['若把火画在扇上，夏天谁肯用它？|猫儿若来，大概比我更会寻地方。','倘把这点暖意留到清晨就好了。|明日向火，且换个方位。'],
 jizo:['往后若有人瞧见这幅像，愿他先觉得亲近。|还想试一回淡墨。'],
 stones:['石头倒好，一句话也不说，尽由人挑。|若是它挑人，不知肯不肯跟我。'],
 birds:['这样一想，做鸟也颇忙。|飞到松外去，后头的事就只好凭我猜了。'],
 reading:[null,'姑记在此。待忘了自己的说法，再读一遍。|若有人从相反处立论，我倒想听听。'],
 sutra:[null,'明日动笔前，先把今日这一行看过。|抄经至此，连执笔也是功课。'],
 flowers:[null,'来年同月，取今日所记对看。|若不是日日惦记，很容易把渐变记成一夜之间的事。'],
 stream:[null,'不妨等一场大雨，再来看此处。|明日若得闲，换到对岸看。'],
 sleep:['真想也缩到那么小，窝进自己的袖里。','一时不忍动，竟也安坐了好一会儿。'],
 stretch:['看得我也跟着伸了腰。','写下来，倒比它伸完还费时。'],
 watch:['原来两只眼睛也能牵着人走。','我先移开了眼。'],
 near:['这时候若有人来叫我，就说我忙吧。','这位客人免茶。']
};
// Essays about remembered events are only eligible for the actual participant.
const essays={
 'sleeve-6':['半尺/只差半尺，偏偏看不见下文。','一卷/兄上若要读，尽可自己展开。今日我只想独看。'],
 'sleeve-7':['饼屑/他盯着我的嘴角。我竟还伸手去擦。','空碟/留到末了的一块，原来是替兄上留的。'],
 'sleeve-8':['失算/才低下头，便给他摸了一把。弟弟也学坏了。','回礼/兄上愣了许久。原来这样有趣。'],
 'sleeve-9':['空处/我端着茶，正不知坐到哪里好。他把书箱挪开了。','两盏/兄上坐得那么远，叫我如何取茶。只得把书箱移开。'],
 'sleeve-10':['使者/猫一句也没说，事情却办得极好。','传话/猫方才还在我膝上。想过来的明明另有其人。'],
 'sleeve-11':['雨脚/只牵了一下他的衣袖。他便陪我听完了这一阵雨。','衣袖/袖子并未被扯住。是我自己想再坐一会儿。'],
 'sleeve-12':['旧碗/一早看见那只碗在他身边，便知道可以过去了。','晨茶/昨日话说得短了些。今早先替兄上温了碗。'],
 'sleeve-13':['柳叶/替他添了一根头发。他竟收下了。','书签/柳叶尚可标记卷次。下回请直接递到手中。'],
 'sleeve-14':['学舌/连他停顿的地方都学像了。他只翻了一页。','下文/兄上已会替我训诫他自己。倒省了许多话。'],
 'sleeve-15':['梦中/梦里有人说要把点心吃完。自然该醒了。','验方/叫兄上三声不应。说到点心，半声便够。'],
 'sleeve-16':['失席/猫端坐其上，弟弟又替它作主。我只好坐在旁边。','先来/坐垫自有先来后到。猫亦如此。'],

 ...Keepsakes.essays,
 // Solo witnesses: the absent brother cannot inherit this observation.
 'open-scroll':['卷边/直义不在书斋，卷子还摊着。我在自己的纸上继续落笔。\n\n看那卷子的样子，倒像屋里还坐着半个直义。',null],
 'unfinished-jizo':[null,'未收笔/兄上不在书斋，画板上的地藏尚未画完。我只在自己的案前展卷。\n\n未完之处，且留待执笔之人。'],
 'mountain-chestnuts':['栗子/山下捎来的栗子，直义把大的分给我，自己拿小的。趁他低头，我换了回来。\n\n小的甜。','栗/大小两枚，拣大的给兄上。低头去取箸，眼角瞥见一只手，极快。\n\n兄上果然换了。'],
 'quiet-tada':['一声/直义坐着睡着了。我把手往袖里一藏，连衣裳也不许它响。\n\n末了却是我自己打了一个喷嚏。',null],
 'quiet-bro':[null,'轻放/兄上在廊下睡去。才知平日随手放下一件东西，竟有这样大的声音。\n\n下回垫一方布。'],
 'dry-scrolls':[null,'散潮/连阴以后，卷边摸起来有些软。今日见晴，趁廊下有风，把书摊开。\n\n一页一页翻过去，竟又把原先略过的几行读完了。'],
 'leave-margin':['一掌/我的砚往旁边一挪，直义的纸便能舒舒服服铺平了。\n\n砚底下露出一小方干净的木头，颜色比四周浅。想来它在这里坐得比我还久。','案上/卷子展到一半，正要折回去看，兄上把砚移了。恰好空出一掌。\n\n他仍旧低头画他的。'],
 'return-margin':['宽处/画到边上，手肘底下忽然宽了。直义把纸收了过去。\n\n看来这一掌宽的地方，是我两个轮流借用的。','余地/前回兄上移砚，今日我把纸收进来一掌。笔尖用不了多少地方，执笔的手却要转得开。'],
 'stone-paper':[null,'不动/纸角屡屡卷起，便借了兄上从溪边拾回的圆石。稍稍移近些，压住了字，移远些，纸又从底下溜出来。\n\n说也奇怪，溪里那么大的水推着它走了不知多少年，如今到了我的案上，偏偏用得着它不肯动这一点。'],
 'reading-question':[null,'书外/读到一半，忽然想起溪边那块低石。有时在，有时却像凭空消失了。\n\n若问一向住在岸上的人，想必立刻便能答我。可我自己也去过那里。往后每次只消多看一眼，如实记下。\n\n书暂且合上。这一处，书里查不出。'],
 'hang-painting':['借宿/地藏挂起来了。我站远些看，直义往旁边移了移。位置一换，连眼神都跟着变。\n\n从前在纸上，想把他安顿在哪里都成。如今进了屋，倒觉得是我们两个来借宿。\n\n这样也好。','高低/今日与兄上挂画。先是站着比量，后来想到平日进了书斋多半坐着，眼睛所在便低了许多。\n\n一幅画有合宜的高低，原来还须问一句，是给谁、在何处看的。'],
 'save-seed':['寄存/替山茶收了一粒籽。要放在哪里才不会忘？想了半日，还是留在它母亲脚边。\n\n泥土记性好过我。若是我忘了，明年它自己长出来，吓我一跳才好。','留种/把山茶籽留在母株旁的湿土里。若来春见芽，须先认清是不是这一粒。\n\n说来可笑，眼下连它会不会发芽还不知道，已经在想凭什么认它了。'],
 'cat-watch':['败阵/我与直义瞧着松枝，猫伏在廊边。一样地屏着气。枝头一动，它猛扑出去。\n\n落叶一枚。\n\n也许它原就要捉那片叶子。这样算来，猜错了的只我们两个。','所图/松枝一动，猫便扑了出去，所获为落叶。\n\n我与兄上都看见了。至于猫本来想捉什么，方才还觉得十分明白，写到纸上，却无从断定。'],
 'show-painting':['见光/才收笔的地藏，给直义一看，他便拿到亮处去了。画时只我一个人，纸上哪里好哪里不好，仿佛都知道。到了他手里，忽然也想凑过去，从他肩头再看一遍。','展画/兄上给我看新画的地藏。拿到亮处，方见衣纹间的淡墨。\n\n一张纸在他案上，如此近，我却要等他递过来，才知道这几日他看着的是怎样一张脸。']
};
function draw(key){
  let n=2166136261;
  for(const c of key)n=Math.imul(n^c.charCodeAt(0),16777619);
  return ((n^(n>>>16))>>>0)/4294967296;
}
const cats=['sleep','near','watch','stretch'];
// A small ink motif is a schematic drawing, not evidence of botanical identity.
// 淡墨小图：没骨风的笔触。叶与花瓣是浓淡不一的墨面，枝是由粗到细的一笔，
// 只用两种墨色和纸色，与绘卷正式画面的「墨描き」一致；不画具体品种。
// b 枝 [x1,y1,cx,cy,x2,y2,起笔宽]  l 叶 [x,y,角度,长,宽,浓淡]  p 花 [x,y,半径,瓣数,转角]
// f 果 [x,y,半径]  d 点 [x,y,半径,浓淡]  g 地 [x1,x2,y]
const plantMotifs={
  shoot:['小芽',[['g',72,170,114],['b',120,114,117,92,124,70,4.2],['l',122,82,-148,40,15,.42],['l',123,77,-28,36,13,.55],
    ['l',124,71,-92,13,6,.8],['d',96,111,1.6,.7],['d',150,113,1.3,.6],['d',140,110,1,.5]]],
  leaf:['新叶',[['b',62,118,102,96,160,34,5],['b',112,86,128,82,150,90,2.4],['l',100,96,-150,42,17,.38],['l',150,90,12,30,12,.5],
    ['l',128,66,-62,34,14,.6],['l',142,52,-12,30,11,.46],['l',158,37,-58,16,7,.82],['d',86,104,1.3,.6]]],
  flower:['花瓣',[['b',100,122,108,96,126,70,3.6],['b',112,96,96,90,84,92,2],['l',84,92,-170,30,13,.5],['l',114,90,-20,28,11,.42],
    ['p',128,56,25,5,-18],['d',128,58,3.2,.85],['d',122,52,1.3,.8],['d',134,53,1.2,.8],['d',133,64,1.2,.8],['d',122,63,1.1,.8]]],
  fruit:['果实',[['b',64,116,104,96,166,36,5.4],['b',118,86,124,72,138,64,2.2],['f',140,84,17],['l',104,95,-158,40,15,.48],
    ['l',152,50,-24,32,12,.55],['l',138,64,-96,12,5,.82]]],
  dormant:['枝叶',[['b',62,120,110,100,170,22,5.8],['b',110,92,96,72,84,56,2.6],['b',132,72,156,66,178,70,2.4],
    ['l',84,57,-118,26,12,.34],['l',178,70,-8,24,10,.4],['d',150,48,2.2,.85],['d',167,29,2,.85],['d',97,75,1.8,.8],['d',160,68,1.7,.8]]]
};
const inkTone=t=>'rgba(47,42,35,'+t+')', f1=n=>Math.round(n*10)/10;
function inkLeaf(x,y,deg,len,wid,tone){
  const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a),tx=x+c*len,ty=y+s*len,mx=x+c*len*.45,my=y+s*len*.45,nx=-s*wid,ny=c*wid;
  return '<path d="M'+f1(x)+' '+f1(y)+'Q'+f1(mx+nx)+' '+f1(my+ny)+' '+f1(tx)+' '+f1(ty)+'Q'+f1(mx-nx*.8)+' '+f1(my-ny*.8)+' '+f1(x)+' '+f1(y)+'Z" fill="'+inkTone(tone)+'"/>'+
    '<path d="M'+f1(x)+' '+f1(y)+'Q'+f1(mx+nx*.12)+' '+f1(my+ny*.12)+' '+f1(x+c*len*.82)+' '+f1(y+s*len*.82)+'" stroke="'+inkTone(Math.min(.9,tone+.3))+'" stroke-width=".8" fill="none"/>';
}
function inkBranch(x1,y1,cx,cy,x2,y2,w){
  const L=[],R=[];
  for(let i=0;i<=12;i++){
    const t=i/12,u=1-t,x=u*u*x1+2*u*t*cx+t*t*x2,y=u*u*y1+2*u*t*cy+t*t*y2;
    let dx=2*u*(cx-x1)+2*t*(x2-cx),dy=2*u*(cy-y1)+2*t*(y2-cy);const n=Math.hypot(dx,dy)||1,h=w*(1-.78*t)/2;
    L.push(f1(x-dy/n*h)+' '+f1(y+dx/n*h));R.unshift(f1(x+dy/n*h)+' '+f1(y-dx/n*h));
  }
  return '<path d="M'+L.join('L')+'L'+R.join('L')+'Z" fill="'+inkTone(.78)+'"/>';
}
function inkMark(op){
  const [k,...v]=op;
  if(k==='b')return inkBranch(...v);
  if(k==='l')return inkLeaf(...v);
  if(k==='d')return '<circle cx="'+v[0]+'" cy="'+v[1]+'" r="'+v[2]+'" fill="'+inkTone(v[3])+'"/>';
  if(k==='g')return '<path d="M'+v[0]+' '+v[2]+'Q'+(v[0]+v[1])/2+' '+(v[2]-5)+' '+v[1]+' '+v[2]+'Q'+(v[0]+v[1])/2+' '+(v[2]+2)+' '+v[0]+' '+v[2]+'Z" fill="'+inkTone(.22)+'"/>';
  if(k==='f'){const [x,y,r]=v;return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+inkTone(.4)+'"/><path d="M'+(x-r*.55)+' '+(y-r*.2)+'A'+r*.6+' '+r*.6+' 0 0 1 '+(x+r*.05)+' '+(y-r*.62)+'" stroke="#f3ead6" stroke-width="'+f1(r*.16)+'" stroke-linecap="round" fill="none" opacity=".6"/><circle cx="'+x+'" cy="'+(y-r+1)+'" r="1.6" fill="'+inkTone(.88)+'"/>'}
  if(k==='p'){const [x,y,r,n,rot]=v;let out='';for(let i=0;i<n;i++)out+=inkLeaf(x,y,rot+i*360/n,r,r*.78,.18+.07*(i%2));return out}
  return '';
}
function plantSketch(stage){
  if(typeof stage!=='string'||!Object.hasOwn(plantMotifs,stage))return null;
  const [title,marks]=plantMotifs[stage],id='plantInk-'+stage;
  return {title,svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 140" role="img" aria-label="'+title+' · 淡墨形态小记">'+
    '<defs><filter id="'+id+'" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="1.8"/></filter></defs>'+
    '<rect x="1" y="1" width="238" height="138" rx="4" fill="#f3ead6"/><path d="M1 128H239V135Q239 139 235 139H5Q1 139 1 135Z" fill="#e9ddc2"/>'+
    '<g filter="url(#'+id+')">'+marks.map(inkMark).join('')+'</g></svg>'};
}
function capturePlantSketch(draft,row){
  if(row.date===draft.date && row.id==='flowers' && row.source==='simulation' &&
      row.participants?.length===1 && row.participants[0]==='直义' &&
      row.fact===row.plantSketch && plantSketch(row.plantSketch))
    draft.plantSketch=row.plantSketch;
}
function collect(h,g,draft,slot,catAway){
  const cat=h.garden.cat;
  writers.forEach((who,i)=>{
    const a=h.actors[who], seen=draft.seen[i];
    if(a?.status==='active'){
      seen[a.id]??=g.minutes;
      if(!catAway&&a.id!=='nap'&&cat.scene===a.scene && cats.includes(cat.action))seen[cat.action]??=g.minutes;
    }
    for(let k=h.recent.length-1;k>=0&&h.recent[k].slot===slot;k--){
      const e=h.recent[k];
      if(i===1){
        capturePlantSketch(draft,e);
        if(e.date===draft.date&&e.id==='hat-study'&&e.source==='simulation'&&e.participants?.length===1&&e.participants[0]===who)draft.hatSketch='hat';
      }
      if(e.participants?.includes(who)&&(Object.hasOwn(leaves,e.id)||Object.hasOwn(essays,e.id)))seen[e.id]??=g.minutes;
    }
  });
}
function grams(body){
  const a=body.replace(/[\s\p{P}]/gu,'');
  return new Set([...a.slice(1)].map((_,i)=>a.slice(i,i+2)));
}
function similar(body,prior){
  const a=grams(body);
  return prior.some(b=>{
    let overlap=0;
    for(const g of a)if(b.has(g))overlap++;
    return 2*overlap>=.75*(a.size+b.size);
  });
}
function write(book,draft,i,other){
  const {date,seen,weather}=draft;
  const seed=date+writers[i], pages=Object.values(book.pages);
  const recent=pages.slice(-90).reverse();
  const bodies=new Set(pages.map(p=>p.notes[i].body));
  // A shared desk milestone takes precedence over the same day's stone movement.
  const subjects=Object.keys(seen[i]);
  if(subjects.includes('slide-round'))subjects.push(...subjects.splice(subjects.indexOf('slide-round'),1));
  for(const id of subjects){
    const essay=essays[id]?.[i];
    if(!essay)continue;
    const [title,body]=essay.split('/');
    if(!bodies.has(body)){
      const task=draft.progress[writers[i]];
      if(task?.step===1)delete book.threads[task.id];
      return {title,body,topics:[id]};
    }
  }
  const choices=[];
  for(const [id,time] of Object.entries({...seen[i],[weather]:0})){
    const text=leaves[id]?.[i];
    if(!text)continue;
    const joint=id!=='pine-watch'&&id.includes('-');
    const last=recent.findIndex(p=>p.notes[i].topics.includes(id));
    const fresh=last<0?20:Math.min(20,last*3);
    for(const item of text.split('|')){
      const [title,line]=item.split('/');
      const age=recent.findIndex(p=>p.notes[i].body.includes(line));
      const named=recent.slice(0,30).some(p=>p.notes.some(n=>n.title===title));
      const score=(age<0?100:age)+fresh+(joint&&last<0?13:0)+(id===weather?-15:0)+
        draw(seed+line)*12-(other?.topics.includes(id)?12:0);
      choices.push({id,time,title,line,score,named,cooling:age>=0&&age<30});
    }
  }
  choices.sort((a,b)=>b.score-a.score);
  const task=draft.progress[writers[i]];
  if(task?.text&&!pages.some(p=>p.notes[i].body.includes(task.text.split('/')[1]))){
    const [title,body]=task.text.split('/');
    return {title,body,topics:[task.id],step:task.step};
  }
  const lead=choices.find(c=>!c.cooling&&!c.named&&c.title!==other?.title)||choices.find(c=>!c.cooling)||choices[0];
  const priorTexts=recent.map(p=>grams(p.notes[i].body));
  const moment=draft.inner?.[writers[i]];
  if(moment&&moment.title!==other?.title&&!bodies.has(moment.body)&&!similar(moment.body,priorTexts)&&
    !recent.slice(0,30).some(p=>p.notes.some(n=>n.title===moment.title)))return moment;
  const note=(body,topics)=>({title:lead.title,body,topics});
  const short=draw(seed+'brief')<.22;
  if(short&&!pages.some(p=>p.notes[i].body.includes(lead.line)))return note(lead.line,[lead.id]);
  const endings=after[lead.id]?.[i]?.split('|')||[];
  for(const end of endings){
    const body=lead.line+'\n'+end;
    if(!bodies.has(body)&&!similar(body,priorTexts)&&!recent.some(p=>p.notes[i].body.includes(lead.line))&&!recent.slice(0,35).some(p=>p.notes[i].body.includes(end)))
      return note(body,[lead.id]);
  }
  // Pick a second, separately witnessed moment. Don't combine a solo activity
  // and its shared variant, or two accounts of the same cat.
  for(const b of choices){
    if(b.cooling||(lead.id.includes("-")&&b.id.includes("-"))||b.line===lead.line||b.id.split('-together')[0]===lead.id.split('-together')[0]||
      (cats.includes(b.id)&&cats.includes(lead.id)))continue;
    const body=lead.line+'\n\n'+b.line;
    if(!similar(body,priorTexts)&&!bodies.has(body)&&!bodies.has(b.line+'\n\n'+lead.line))return note(body,[lead.id,b.id]);
  }
  // A whole day can be occupied by a scripted scene. Don't invent an outing.
  if(!bodies.has(lead.line))return note(lead.line,[lead.id]);
  const prior=pages.filter(p=>p.notes[i].body.includes(lead.line)).at(-1);
  // Dates in the marginal cross-reference distinguish recurring observations.
  const gap=Math.round((Date.parse(date)-Date.parse(prior.date))/day);
  const back=prior.date;
  return note(lead.line+'\n\n'+(i?'距'+back+'记下此事，已过'+gap+'日。':'翻到'+back+'那一页，竟也记了这个。')+
    (gap===1?'昨日的墨还新。':''),[lead.id]);
}
function finish(book,draft,h){
  if(book.pages[draft.date])return;
  progress(book,draft,h);
  if(h.inner?.date===draft.date)draft.inner=h.inner.notes;
  const one=write(book,draft,0);
  const notes=[one,write(book,draft,1,one)];
  const events=h.recent.filter(e=>e.date===draft.date);
  const annals=[], cat=[];
  const recent=new Set(Object.values(book.pages).slice(-30).flatMap(p=>[...p.annals,...p.cat]));
  for(const e of events){
    if(!e.text||recent.has(e.text))continue;
    if(e.id==='round-paw')cat.unshift(e.text);
    else if(['cat-home','cat-watch','town-two-cats','cat-cord','cat-recall'].includes(e.id))cat.push(e.text);
    else if(e.id.startsWith('sleeve-')||Object.hasOwn(Keepsakes.essays,e.id))annals.unshift(e.text);
    else if(e.done||['seedling','save-seed','flower','fruit','shoot','notice-plant','notice-bird','compare-water','path-meeting','plant-sketch-seen','plant-sketch-decline'].includes(e.id))annals.push(e.text);
    recent.add(e.text);
  }
  book.pages[draft.date]={date:draft.date,weather:draft.weather,home:Daily.leaf(h,draft.date),notes,annals:annals.slice(0,3),cat:cat.slice(0,1)};
  if(h.household?.date===draft.date){
    const {sketch,inquiry}=h.household, home=book.pages[draft.date].home;
    for(const key of ['landscape','banks'])if(h.household[key])home[key]=h.household[key];
    if(sketch)home.sketch=sketch;
    if(Number.isInteger(inquiry))home.inquiry=inquiry;
  }
  if(plantSketch(draft.plantSketch))book.pages[draft.date].home.plantSketch=draft.plantSketch;
  if(draft.hatSketch==='hat')book.pages[draft.date].home.hatSketch='hat';
  book.last=draft.date;
}
function observe(state,h,g,slot){
  const book=state.daybook;
  if(!book||g.date<book.start||g.date<=book.last)return;
  if(!book.draft||book.draft.date!==g.date)book.draft={date:g.date,weather:g.weather.kind,seen:[{},{}]};
  collect(h,g,book.draft,slot,!!state.away?.cat);
  if(g.minutes>=1260){
    finish(book,book.draft,h);
    delete book.draft;
  }
}
function enable(state,now,env){
  const g=env(now);
  state.daybook??={start:g.date,last:'',pages:{}};
  if(state.livingHistory?.cursor===Math.floor(now/900000)&&!state.daybook.draft)
    observe(state,state.livingHistory,g,state.livingHistory.cursor);
}
const api={enable,observe,writers,plantSketch};
if(typeof module!=='undefined')module.exports=api;
else root.SanjoDaybook=api;
})(globalThis);
