// Vorschlag der Farbreihen für die Welt Nil. Die Reihe „moss“ ist hier Sand: Boden und trockenes Gras tragen ihn im blauen Kanal.
import { himmel, type Tonsatz, type Zeit } from './kit/tone';

export const TOENE: Record<Zeit, Tonsatz> = {
  morning: {
    sky: himmel('#4f7f9c #7ba6ac #c3c2a6 #f0cf9a #f8d28e #f4c07c #e8a86a'), haze: '#d8bd98', hazeLight: '#ffe2a2', above: '#9aa09a', below: '#7c6644', key: '#ffd98c', glint: '#fff0be', water: '#2f7076',
    ramps: {
      cloud: '#8a98a0 #b0aca4 #e2c09c #f8d6a4 #ffe8bc #fff6da', far1: '#8c8a98 #b79c90 #e4b88c #ffe0a8', far2: '#94786c #c49a70 #ecc084 #ffe6a8', forest1: '#5e7468 #84886a #b89e6c #e8c884', forest2: '#33564e #4c6e4c #8a8a4e #dcb45c #ffe290',
      depths: '#5c7a66 #869268 #c4b06c #f2d080', leaf: '#12302a #1f4a36 #3c6636 #7c8a36 #ccac48 #ffe07c', bark: '#1e2024 #42322a #705238 #ac7c48 #f6c878', moss: '#5a463c #946c4a #cc9c62 #f0c880 #ffe8ac',
      earth: '#241c1a #4a3426 #765234 #aa7c4a #eabc70', grass: '#1a3826 #3a5e2c #80883a #d8bc52 #fff094', stone: '#3c3430 #6e5844 #a88458 #e0b878 #ffe6aa', castle: '#665670 #a07464 #e2a868 #ffe4a6', front: '#0a1814 #10221c #1a3026',
    },
  },
  day: {
    sky: himmel('#2f7fb4 #559fc4 #8ec0cc #bcd4c4 #dcdcb8 #ecdcaa #f0d49a'), haze: '#d4cdb0', hazeLight: '#f8e8bc', above: '#b4c0c0', below: '#8c7650', key: '#ffeec0', glint: '#fffae0', water: '#2a7f8c',
    ramps: {
      cloud: '#98b0ba #bccac8 #e6e2d0 #fbf0da #fffaec #ffffff', far1: '#8c98a4 #b8a898 #e0c49c #f8e2b4', far2: '#b08e6c #d8b07a #f0d098 #ffecbc', forest1: '#5c8068 #829468 #b4aa74 #e0cc90', forest2: '#2e6248 #4c7c44 #869448 #ccb45c #f4e08c',
      depths: '#4e8060 #7c9c60 #bcb868 #ecdc88', leaf: '#0f3a2a #1e5a34 #407a36 #7c9c3c #c4bc54 #f8ec90', bark: '#242422 #4c3c30 #7e6044 #b48c5c #f0d094', moss: '#7c6248 #b08a5a #dcb676 #f8dc9c #fff2c8',
      earth: '#2c221c #573e2a #8a623e #bc8e5a #ecc888', grass: '#1a4826 #3f742c #8a9c3c #d0c45c #fbf4a0', stone: '#4c4238 #82694c #bc9866 #ecca8c #fff0c0', castle: '#7c6a62 #b88f66 #eec488 #fff0c0', front: '#0c2018 #142e20 #20402a',
    },
  },
  evening: {
    sky: himmel('#2a4468 #5a5c80 #a4707c #dc8864 #f59a50 #f08440 #d8683c'), haze: '#c88a6c', hazeLight: '#ffbe68', above: '#867a80', below: '#66492e', key: '#ffbc5c', glint: '#ffcf84', water: '#1f4c5e',
    ramps: {
      cloud: '#5c5a74 #8a6a7a #c87c68 #f49a58 #ffc270 #ffe6ae', far1: '#6a5a7c #92667a #d2886a #ffc078', far2: '#6c4854 #a4654e #e0924e #ffcc76', forest1: '#46525a #6c6454 #a0804e #e6b05c', forest2: '#1e3638 #344a3c #6e6638 #d09a3c #ffd26c',
      depths: '#46544c #746c50 #b48c4e #f0b85c', leaf: '#0d1f22 #17352e #2c4c30 #66702f #c49636 #ffd062', bark: '#17161c #35261f #60422e #a46c3a #f8b454', moss: '#3e2c32 #70493a #b07a48 #e8ae5a #ffd884',
      earth: '#1c1516 #3c2820 #66442c #a06c3c #e4a452', grass: '#13281f #2f4826 #70722c #cca43e #ffe07a', stone: '#2c2428 #5c4438 #946a48 #d09a5c #ffd080', castle: '#462f52 #7c4a50 #d0824a #ffd080', front: '#081210 #0d1a16 #15261e',
    },
  },
  ember: {
    sky: himmel('#1e2a50 #433a64 #84486a #bc5650 #d8683c #cc5434 #a8403a'), haze: '#9c5a5a', hazeLight: '#f08a4c', above: '#625a72', below: '#4c3228', key: '#ff944a', glint: '#ffac64', water: '#1c3a50',
    ramps: {
      cloud: '#3e3c5c #6a4866 #a8545a #dc6c48 #ff9a54 #ffd090', far1: '#4a4064 #724a66 #b45e54 #f0905a', far2: '#4c3444 #804840 #c06a42 #f8a458', forest1: '#343c4c #544a48 #805e42 #c48448', forest2: '#162a30 #283a32 #544c30 #a87434 #f0a850',
      depths: '#343e42 #5a5042 #90683e #cc8c48', leaf: '#0a181e #122a28 #223c2a #50582a #a07230 #f8ae52', bark: '#121218 #2a1e1c #4c3428 #865432 #e0944a', moss: '#2e2230 #563836 #8c5a40 #c8864c #f8b468',
      earth: '#161114 #30201c #523626 #825432 #c88446', grass: '#0f2020 #243a24 #56582a #a47e36 #f0b85c', stone: '#221c26 #483634 #765442 #b07a50 #f0ae68', castle: '#30243e #5a3646 #a85c42 #f8a860', front: '#060d0f #0a1414 #101e1a',
    },
  },
  night: {
    sky: himmel('#0c1732 #142244 #1f3258 #2c4468 #3a5274 #445a76 #46566c'), haze: '#34486a', hazeLight: '#7c98bc', above: '#46587e', below: '#2c2e38', key: '#a8c4ec', glint: '#cfe0fa', water: '#122c48',
    ramps: {
      cloud: '#1c2a48 #2a3c5e #40557a #6480a2 #98b2cc #d2e0ee', far1: '#26365a #344668 #526788 #8ca4c0', far2: '#2a3350 #3e4860 #626c84 #a0aec2', forest1: '#1e3246 #2c4050 #445664 #748a98', forest2: '#0e1e2e #18303a #2e4648 #5c7678 #a4bcbc',
      depths: '#1a3040 #28424c #405c62 #6c8a8e', leaf: '#071320 #0c2230 #16363c #2c5050 #5c8280 #b0d0c8', bark: '#0b0f1a #181e2c #2c3444 #525e74 #a4b4cc', moss: '#1c2234 #30384c #50586c #808a9c #c0cad8',
      earth: '#0c0e18 #181c28 #2a303e #4a5264 #8490a6', grass: '#081a24 #12302f #28484a #5a7e78 #b4d4c8', stone: '#161c2a #2a3242 #485264 #76829a #bccade', castle: '#28344e #3c4862 #667490 #b0bed4', front: '#03080f #060e16 #0b161e',
    },
  },
};

/** Stärke der Lichtbahnen gegenüber dem Wald: Unter Palmen ist es offener, die Bahnen bleiben zarter. */
export const STRAHLEN = 0.42;
