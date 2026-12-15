story 2
label opening
scene consulate
show Alden neutral at offer
show Gorgon neutral at desk_guard
look Alden Gorgon
look Gorgon Alden
camera medium-two Alden Gorgon cut
Alden: 我相信你。
Alden: 你可以喝一点我的血。
Alden: 我是说，如果你想喝的话。
label trust_hand
camera detail Gorgon desk cut
# touch Alden right Gorgon desk
# acting Alden trust-through-fear subtle
I: 我把包着绷带的右手放在桌子上。
Gorgon: 不用了。
label jar_indication
look Gorgon down
camera detail Gorgon jar cut
container Gorgon jar indicate
I: 他说得很平静。我跟着他的手，看向辣酱的瓶子。
Gorgon: 给你包手之前，我就把几滴血放在里面了。
Gorgon: 万一你真的想给我呢？
choice notice
option jar "看看辣酱的瓶子。" -> notice_jar
option hand "看看自己的手。" -> notice_hand
label notice_jar
I: 原来，血已经在辣酱里了。
goto blood_soup
label notice_hand
I: 我看看自己的右手。他包得好好的。
goto blood_soup
label blood_soup
camera medium-two Alden Gorgon cut
# acting Alden suppress-laugh subtle
Alden: 所以，你用我的血做了碗冷汤。
Alden: 这可真是……听起来一点也不可怕。
Alden: 嗯。我是认真的。
label eye_meet
look Gorgon Alden
walk Alden to step_back
camera listener Alden cut
# acting Alden brace-for-impact normal
I: 他抬头看我。我想都没想，就往后退了一步。
I: 我以为，上次那种感觉又要来了。
I: 可这一次，什么事也没发生。
label reflection
camera detail Gorgon eye over 1.1
I: 他的眼睛像黑色的水，我在里面看见了自己。
Gorgon: 我明白了。你是真的想好了。
label dear
camera close Gorgon cut
# acting Gorgon quiet-appraisal normal
Gorgon: 你真是……有心了。
label lid_open
camera detail Gorgon jar cut
container Gorgon jar open
I: 他没再多说什么，打开了桌子上那个瓶子。
label sip
camera medium Gorgon cut
container Gorgon jar sip
I: 他把瓶子送到嘴边，喝了一小口。
label held_breath
camera listener Alden cut
container Gorgon jar set-down
# acting Alden hold-breath normal
I: 我屏住气，握紧了拳头。
I: 我以为会听到天使唱歌，或者眼前一下子全是光。
I: 也许连阿尔托纳的军队都会打过来。
label nothing
camera medium-two Alden Gorgon cut
I: 可是，什么都没发生。真的，什么都没有。
label almost_ask
camera negative Alden right cut
# acting Alden reconsider-question normal
Alden: 那……
choice question
option wonder "想想自己想问什么。" -> wonder
option answer "想想他能说什么。" -> answer
label wonder
I: 我想知道，这到底是怎么回事。
goto safer
label answer
I: 我想听他自己怎么说。
goto safer
label safer
I: 可问这种问题有什么用？有些话，他说不了。
label taste
camera medium-two Alden Gorgon cut
Alden: 喝起来怎么样？
label deadpan
camera listener Alden cut
# acting Alden wait-for-answer subtle after 350
Gorgon: 就是辣酱的味道。
Gorgon: 我又没划开你的脖子，让血全流进去。
Gorgon: 就那么几滴。
label still_waiting
camera medium-two Alden Gorgon cut
# acting Alden wait-for-answer subtle
I: 我还在等。等什么呢？我自己也不知道。
I: 他明明说过不能说，我却还在等他说些什么。
label back_to_room
# acting Alden release-breath subtle
I: 过了好一会儿，我才回过神来。
end
