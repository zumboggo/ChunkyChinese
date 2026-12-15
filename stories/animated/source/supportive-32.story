story 2
label opening
scene consulate
show Alden neutral at step_back
show Gorgon neutral at desk_guard
look Alden Gorgon
look Gorgon Alden
camera medium-two Alden Gorgon cut
# acting Alden wait-for-answer normal
Alden: 那，现在呢？接下来我们要做什么？
label home
camera listener Alden cut
Gorgon: 你先回家，睡上几个小时。
Gorgon: 今天晚一点，再回来上课。
label just_that
camera negative Alden right cut
# acting Alden expectation-falls normal
Alden: 就这样？
I: 他没有马上说话，只是舔了一下嘴唇。
label consider
camera close Gorgon cut
# acting Gorgon weigh-an-answer normal
I: 他的头往左边一歪，又往右边一歪。这样来回了几次。
choice attention
option face "看看他的脸。" -> take_face
option jar "看看瓶子。" -> take_jar
label take_face
I: 他的头又往一边动了一下。
goto evening
label take_jar
I: 瓶子还开着。
goto evening
label evening
camera medium-two Alden Gorgon cut
Gorgon: 嗯……你晚上再来吧。
Gorgon: 到时候，我们说说你以后的打算。
Alden: 我的打算？什么打算？
label jar_glance
look Gorgon down
camera medium Gorgon cut
I: 他没有看我。他低下头，看了看瓶子里的辣酱。
label future
look Gorgon Alden
camera close Gorgon cut
# acting Gorgon quiet-appraisal normal
Gorgon: 你以前跟我说过，你对以后的生活有些想法。
Gorgon: 要是系统选了你，你想做什么，你心里已经想好了。
Gorgon: 我很想听你说说这些事。
label unexpected
camera listener Alden cut
# acting Alden receive-kindness normal
Alden: 哦。好啊。
label head_scratch
camera listener Alden cut
# acting Alden scratch-and-tease normal
I: 我不知道说什么好，就抓了抓后脑勺。
label tease
camera medium-two Alden Gorgon cut
# acting Alden suppress-laugh normal
Alden: 其实，你要是觉得我们的睡衣派对很好玩……
Alden: 想再来一次，跟我说一声就好了。
Alden: 真的。你不用找个原因才叫我来。
label still_face
camera close Gorgon cut
# acting Gorgon dry-amusement normal
Gorgon: 我真希望，我也能像你们人类那样翻白眼。
Gorgon: 什么话也不用说，心里是什么意思，人家一看就知道。
label snort
camera listener Alden cut
# acting Alden laugh-break normal
I: 我一听就笑了，鼻子里还哼了一声。
label pack
walk Alden to packing
camera wide cut
I: 我们就说到这儿。我拿好东西，准备走了。
label notice
animal Alden Victor carrier notice
camera detail Alden animal cut
I: 可是，还有维克多呢。我得让这只猫回到箱子里。
choice pack_focus
option cat "先看看猫。" -> take_cat
option crate "先看看箱子。" -> take_crate
label take_cat
I: 它的耳朵先动了一下。
goto resist
label take_crate
I: 箱子的门还开着。
goto resist
label resist
animal Alden Victor carrier brace
camera detail Alden packing cut
I: 我刚要把它抱起来，它就用力往后一坐。它可不想进去。
label near_miss
animal Alden Victor carrier dodge
camera detail Alden near-miss cut
I: 我一下子把手拿开。再晚一点，我可就少一根手指了。
label settle
animal Alden Victor carrier settle
camera detail Alden packing cut
# acting Alden recover-dignity normal
I: 等它终于进了箱子，我们两个都快没气了，好像刚跑了很远的路。
label tin
animal Alden Victor carrier discard
camera detail Alden packing cut
I: 金枪鱼早就吃完了。我把空罐头扔进垃圾桶。
label farewell
walk Alden to door
camera wide cut
I: 这下可以走了。我走到门口。
Alden: 戈尔贡，过几个小时再见。
Alden: 那，晚上我们还要见面，对吧？
Gorgon: 对。
Alden: 好。
label handle
look Alden down
animal Alden Victor carrier handle
camera detail Alden handle cut
I: 我已经把手放在门把手上了。
label interrupted
look Alden Gorgon
camera detail Alden departure cut
# acting Alden caught-mid-motion normal
I: 就在这时，我听到他又说——
end
