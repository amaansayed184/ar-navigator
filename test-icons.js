const icons = require('@tabler/icons-react-native');
const check = [
  'IconUsers',
  'IconHeart',
  'IconWallet',
  'IconDiamond',
  'IconTrees',
  'IconMountain',
  'IconBuildingMonument',
  'IconScroll',
  'IconSparkles',
  'IconMoon',
  'IconCamera',
  'IconShoppingBag',
  'IconToolsKitchen2',
  'IconPaw',
  'IconAccessible',
  'IconCloudRain',
  'IconDeviceLaptop',
  'IconMoodKid',
  'IconUser',
  'IconThumbUp',
  'IconMapPin',
  'IconSunrise',
  'IconSunset',
  'IconStar',
];
check.forEach((i) => {
  if (icons[i] === undefined) console.log(i + ' is undefined!');
});
