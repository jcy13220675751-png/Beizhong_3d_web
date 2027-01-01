(() => {
  'use strict'
  const revisions={"lobby":"2.1","lobbyOver":"2.1","lobbyVine":"2.1","lobbyStar":"2.1","aEmpty":"2.1","aDesks":"2.1","aLight":"2.1","aBlueWalk":"2.1","aBlueEnd":"2.1","aSummer":"2.1","aShade":"2.1","aGlassRail":"2.1","aHighRail":"2.1","aFieldLine":"2.1","zilinDoor":"2.1","zilinBlue":"2.1","cBase":"2.1","planeWindow":"2.1","pineGrate":"2.1","trackTrees":"2.1","gardenLook":"2.1","gateWinter":"2.1","lobbyGrid":"2.1","lobbyColumn":"2.1","lobbyExit":"2.1","aCourtRail":"2.1","aRail":"2.1","glassMotto":"2.1","aWing":"2.1","aCourtHigh":"2.1","entranceGrid":"2.1","aWalk":"2.1","aCourt":"2.1","lintel":"2.1","zilin":"2.1","annexGlass":"2.1","airRoof":"2.1","eastFascia":"2.1","westVeranda":"2.1","westWords":"2.1","cRain":"2.1","stairFront":"2.1","winter104":"2.1","cWest":"2.1","zilinSign":"2.1","office":"2.1","airProfile":"2.1","aEnd":"2.1","steps":"2.1","pole":"2.1","annexFront":"2.1","stairsAerial":"2.1","westPhoto":"2.1","stepProfile":"2.1","airTail":"2.1","aSouth":"2.1","airLibrary":"2.1","water":"2.1","pillarFoot":"2.1","aviation":"2.1","rings":"2.1","gallery":"2.1","axis":"2.1","ringSW":"2.1","airPlaza":"2.1","plaza19":"2.1","west":"2.1","jetLetter":"2.1","wing":"2.1","badge":"2.1","entryLevels":"2.1","ringRise":"2.1","courtyard":"2.1","eight":"2.1","ringLow":"2.1","rampWest":"2.1","atLanding":"2.1","overGallery":"2.1","plaza22":"2.1","libRoof":"2.1","aNorthDepth":"2.1","arrival":"2.1","elev":"2.1","roundSigns":"2.1","ringNE":"2.1","userStair":"2.1","trackTop":"2.1","airGate":"2.1","south":"2.1","memo":"2.1","grove":"2.1","aircraft":"2.1","westTrack":"2.1","dzPlate":"2.1","teachingAir":"2.1","westTurf":"2.1","airDoors":"2.1","bRoof":"2.1","southHigh":"2.1","cityAir":"2.1","officeCourt":"2.1","fromWest":"2.1","flag":"2.1","plan":"2.1","front":"2.1","approach":"2.1","panorama":"2.1","officeSouth":"2.1","fromEast":"2.1","winter":"2.1","eatAerial":"2.1","training":"2.1","drain25":"2.1","cabinEast":"2.1","sideFilm":"2.1","streetGate":"2.1","ballWest":"2.1","exam26":"2.1","readEnd":"2.1","gate139":"2.1","gateSide":"2.1","eastFilm":"2.1","aCourtSteps":"2.1","bikeCourt":"2.1","front23":"2.1","eastSplit":"2.1","refectoryTop":"2.1","door":"2.1","libEastern":"2.1","aCourtWest":"2.1","eastWalk":"2.1","jetPlinth":"2.1","artCrown":"2.1","bCourt":"2.1","fromNorth":"2.1","inscription":"2.1","booth":"2.1","westAxis":"2.1","eastThrough":"2.1","residence":"2.1","highMat":"2.1","cCourt":"2.1","carLane":"2.1","dineTower":"2.1","readChair":"2.1","gateFoot":"2.1","libSurvey":"2.1","bookbar":"2.1","Cglass":"2.1","dineReturn":"2.1","north":"2.1","aAviation":"2.1","aTurn":"2.1","aReturn":"2.1","aCollege":"2.1","hexWall":"2.1","airFoyer":"2.1","airDoorDetail":"2.1","cDoor":"2.1","cPhoto":"2.1","pondSign":"2.1","plumStem":"2.1"}
  const current=document.getElementById('checkHere')||document.querySelector('#evidence [data-check]')
  if(!current)return
  const link=document.createElement('a')
  link.textContent='前后对比 ↗'
  link.className='changeHere'
  const sync=()=>{
    const key=new URL(current.href,document.baseURI).searchParams.get('view')
    const version=Object.hasOwn(revisions,key)?revisions[key]:null
    link.hidden=!version
    link.href=version?'updates.html#'+version+'/'+key:'updates.html'
    link.title=version?'查看 '+version+' 版的前后对比':'更新日志'
  }
  current.after(link)
  new MutationObserver(sync).observe(current,{attributes:true,attributeFilter:['href']})
  sync()
})()
