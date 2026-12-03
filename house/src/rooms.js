// Metre coordinates from the B02/R2 Blender scene use the glTF axis basis.
export const rooms = [
  { id:"path", label:"岛上花架", foot:[.64,.1,11.8], look:[.50,2.58,2.65] },
  { id:"mail", label:"门口信箱", foot:[2.40,.03,6.55], look:"Mailbox_Target" },
  { id:"atrium", label:"魔法中庭", foot:[.56,.346,2.15], look:[.35,3.0,-.72] },
  { id:"salon", label:"西客厅", foot:[-4.17,.346,.35], look:[-5.71,.98,2.54] },
  { id:"study", label:"东书房", foot:[5.30,.346,.82], look:"Computer_Target" },
  { id:"music", label:"音乐角", foot:[-5.63,.346,-2.98], look:"Music_Keys_Preview" },
  { id:"cabinet", label:"藏品室", foot:[-5.07,3.4,-2.88], look:"Cabinet_R0_Orrery_Target" },
  { id:"bedroom", label:"卧室", foot:[5.53,3.4,.115], look:[5.52,4,-1.99] },
  { id:"gallery", label:"回忆廊", foot:[0,3.4,2.02], look:"Gallery_Target" },
  { id:"attic", label:"阁楼", foot:[-5.685,3.4,2.396], look:[-6.34,4.58,2.41] }
];

const site = (title,route) => ({title,route});
export const objects = [
  {id:"mailbox",room:"mail",name:"门口信箱",target:"Mailbox_Target", description:"从岛上寄一句话。原收藏馆的写信和阅读都从这里打开。", links:[site("写给她","for-her"),site("看信件","letters")]},
  {id:"winter-seat",room:"atrium",name:"冬园双人座",target:[.35,1.04,-1.48],description:"两个人可以并排看中庭。抬头看穹顶，星仪悬在二层廊桥中央。"},
  {id:"armillary",room:"atrium",name:"中庭星仪",target:[.40,4.68,-.46],radius:5.4,description:"楼下可以仰望星仪。到回忆廊可从与环架接近的高度看铜轴与环圈。", links:[site("看看我们的日子","timeline")]},
  {id:"computer",room:"study",name:"书房电脑",target:"Computer_Target",radius:2.75,links:[site("打开收藏馆","home"),site("写给她","for-her"),site("信件","letters")]},
  {id:"letter-shelf",room:"study",name:"书房信件架",target:"Letters_Target",links:[site("读信件","letters"),site("写给她","for-her")]},
  {id:"study-book",room:"study",name:"书房标本画",target:[7.20,2.00,2.33],description:"靠近窗座可以看到纸页、标本和木框。"},
  {id:"album",room:"salon",name:"客厅相册",target:"Album_Target",links:[site("翻开相册","photos")]},
  {id:"sofa",room:"salon",name:"双人月桂沙发",target:[-5.30,1.04,3.05],description:"胡桃木双拱与灰玫瑰织物，鼠尾草和杏色腰枕分别绣着月桂。"},
  {id:"tea",room:"salon",name:"茶几上的两只杯子",target:[-5.34,.83,1.91],description:"两席之间的胡桃木与石面茶几。端详桌面边缘的黄铜细线。"},
  {id:"fireplace",room:"salon",name:"魔法壁炉",target:[-5.41,.97,-.63],radius:2.95,description:"暖玫瑰石拱围着砖砌炉膛。抬眼可以看到浅浮雕月桂和双弧框。"},
  {id:"piano",room:"music",name:"音乐角钢琴",target:"Music_Keys_Preview",description:"前方是演奏位，另一侧是陪听座。琴键可以试听一小段音阶。",sound:true},
  {id:"metronome",room:"music",name:"胡桃木节拍器",target:[-5.065,1.79,-1.492],description:"铜刻线、摆杆和滑块都做成了独立部件。这里可以试听三拍。",beat:true},
  {id:"orrery", room:"cabinet",name:"藏品室星仪",target:"Cabinet_R0_Orrery_Target",links:[site("打开藏品区","artifacts")]},
  {id:"specimens",room:"cabinet",name:"蕨叶和飞蛾标本",target:[-4.355,4.84,-1.49],description:"两个带斜撑的标本卡夹在旧书两侧，印画画的是庭园飞蛾与蕨叶。"},
  {id:"bed",room:"bedroom",name:"双人床与织物",target:[5.52,4.09,1.98],description:"原蓝灰被褥上是灰玫瑰腰枕，滚边与缝线沿织物曲面。",links:[site("打开照片","photos")]},
  {id:"dresser",room:"bedroom",name:"梳妆台的陶瓶",target:[4.792,4.32,-1.158],description:"蓝灰釉陶瓶里是两枝带叶脉的干月桂，旁边有首饰托盘和书。"},
  {id:"map",room:"gallery",name:"岛图与题签",target:"Memory_R0_NorthMap",description:"岛图下方的两张题签画着花园和潮线。",links:[site("看我们的日子","timeline")]},
  {id:"gallery-photo",room:"gallery",name:"南桥的回忆照片",target:"Gallery_Target",links:[site("打开回忆时间线","timeline"),site("翻看相册","photos")]},
  {id:"scope",room:"attic",name:"黄铜望远镜",target:[-6.34,4.58,2.41],description:"镜筒朝西窗。站到目镜后，能同时看到窗外和桌边观察手记。"},
  {id:"planisphere",room:"attic",name:"星盘与观察手记",target:[-5.63,4.22,3.82],description:"桌上的青蓝星盘与藏品室的星仪相呼应。",links:[site("翻开愿望册","wishes")]},
  {id:"starmap",room:"attic",name:"北墙星图",target:"Attic_R0_Starmap",description:"这是阁楼的纸本星图，窗凳在其右下方。"}
];

export const zone = (x,y,z) => {
  if (z>4.95) return z<7.7?"mail":"path";
  if (y<2) {
    if (x<-3.02) return z<-1.11?"music":"salon";
    if (x>3.82 && z> -1.40) return "study";
    return "atrium";
  }
  if (x<-3.02) return z<-1.11?"cabinet":"attic";
  if (x>3.82 && z>-1.4) return "bedroom";
  return "gallery";
};
