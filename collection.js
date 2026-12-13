/* Ratings describe handling tradeoffs. The starter's 80 is the baseline. */
(function () {
  'use strict';
  const cars=[
    ['海风 07',0,0x00d8ec,'均衡型',[80,80,80,80,80]],
    ['赤焰拉力',900,0xff493d,'起步型',[78,80,85,82,76]],
    ['青柠脉冲',1800,0xaff233,'灵巧型',[79,86,81,79,77]],
    ['紫电幻影',3000,0x9c58ff,'氮气型',[81,79,78,78,87]],
    ['曜金流光',4600,0xf5f4eb,'稳定型',[82,78,80,87,77]],
    ['极夜星驰',6800,0x233466,'极速型',[87,77,78,80,83]]
  ].map(([name,price,paint,tag,stats])=>({name,price,paint,tag,stats}));
  const pilots=[
    ['小风',0,'初始车手','白色头盔，青色条纹，准备好迎接第一个弯道。'],
    ['璃音',800,'数据领航员','用蓝色双髻接收信号，能在一瞬间算出弯心。'],
    ['桃芯',1500,'猫耳助手','耳尖闪烁的时候，她已经看准了超车的机会。'],
    ['星弥',2600,'星际信使','把夜空装进发梢，最喜欢霓虹赛道的最后一圈。'],
    ['曦羽',4000,'晨光守护者','金色羽翼迎着朝霞，陪你奔向下一个终点。']
  ].map(([name,price,tag,description])=>({name,price,tag,description}));
  const pets=[
    ['橘子',0,'围巾小狐','摇一摇蓬松的尾巴，在大厅陪你准备出发。'],
    ['泡泡',600,'机械兔','喜欢悬浮在空中，竖起耳朵听引擎的声音。'],
    ['团子',1000,'粉樱六角龙','从晴空海湾一路漂到这里，最爱轻盈地跳舞。'],
    ['夜巡',2100,'星空幼龙','小小的金色龙角，在月光下闪闪发亮。']
  ].map(([name,price,tag,description])=>({name,price,tag,description}));
  const catalog={cars,pets,pilots};
  const types=Object.keys(catalog);
  function garage(data={}) {
    if(!data||typeof data!=='object')data={};
    const value=Number.isSafeInteger(data.coins)&&data.coins>=0?data.coins:1200;
    const g={name:typeof data.name==='string'&&data.name.trim()?Array.from(data.name.trim()).slice(0,10).join(''):'逐风新星',
      coins:value,owned:{},gear:{},paints:{},stats:{}};
    for(const key of ['races','wins','podiums','solo','earnings']){
      const count=data.stats?.[key];
      g.stats[key]=Number.isSafeInteger(count)&&count>=0?count:0;
    }
    for(const kind of types) {
      const inventory=data.owned?.[kind];
      g.owned[kind]=catalog[kind].map((_,i)=>i).filter(i=>!i||(Array.isArray(inventory)&&inventory.includes(i)));
      const worn=data.gear?.[kind];
      g.gear[kind]=g.owned[kind].includes(worn)?worn:0;
    }
    for(const id of g.owned.cars){
      const color=data.paints?.[id];
      if(Number.isInteger(color)&&color>=0&&color<=0xffffff)g.paints[id]=color;
    }
    return g;
  }
  function equip(g,kind,id,confirmed=false) {
    if(!types.includes(kind)||!Number.isInteger(id)||!catalog[kind][id])return false;
    if(!g.owned[kind].includes(id)){
      const price=catalog[kind][id].price;
      if(!confirmed||price>g.coins)return false;
      g.coins-=price;
      g.owned[kind].push(id);
    }
    g.gear[kind]=id;
    return true;
  }
  function reward(g,race,record) {
    if(!race.finished||race.rewarded)return 0;
    race.rewarded=true;
    const solo=race.cars.length===1;
    const amount=300+race.track.id*35+(solo?80:(6-race.rank)*38)+(record?80:0);
    g.stats.races++;
    if(solo)g.stats.solo++;
    else {
      if(race.rank===1)g.stats.wins++;
      if(race.rank<=3)g.stats.podiums++;
    }
    g.stats.earnings+=amount;
    g.coins+=amount;
    return amount;
  }
  window.Collection={catalog,garage,equip,reward};
})();
