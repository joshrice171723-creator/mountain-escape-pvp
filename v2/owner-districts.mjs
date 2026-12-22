import batch from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}

// Each line follows the approach, a feature inside the footprint and a final sightline.
// The two overrides start on the surveyed high trail and the south bridge approach.
const walks={
  zone01:[
    [-130,-39,'Follow the bend between the oak gateposts.'],
    [-130,-44,'Look for the rubble footings beneath the lookout.'],
    [-127,-47,'Turn toward the far wall and check the viewing slot.']],
  zone02:[
    [250,-62,'Watch the dirt path meet the stone terrace.'],
    [250,-71,'Cross the open apron facing the ridge.'],
    [257,-77,'Turn toward the terrace edge and check the drop.']],
  zone03:[
    [-130,-132,'Pass between the tied-back hide gates.'],
    [-130,-145,'Check both fence lines from the open camp lane.'],
    [-130,-158,'Follow the gap in the north fence toward the pines.']],
  zone04:[
    [160,-152,'Take the diagonal approach through the fir palisade.'],
    [160,-168,'Watch the banner come into view across the yard.'],
    [160,-184,'Check the retreat past the recessed braces.']],
  zone05:[
    [-228,-248,'Enter through the offset south gate.'],
    [-225,-266,'Angle across the yard between the timber rails.'],
    [-222,-284,'Find the second gate on the east side of the centerline.']],
  zone06:[
    [140,-257.5,'Follow the worn trail under the limestone lip.'],
    [140,-272.5,'Use the daylight at the second mouth to guide the run.'],
    [140,-279,'Leave the overhang and check the turn into the valley.']],
  zone07:[
    [-183,-377,'Look up at the broken crown as the road bends.'],
    [-183,-386,'Enter the tower beside the west stair.'],
    [-179,-390,'Check how much of the lower fork the masonry hides.']],
  zone08:[
    [155,-360,'Enter the kiln between its basalt piers.'],
    [155,-370,'Look right for the recessed firebox.'],
    [155,-380,'Check the light at the north exit under the brick vault.']],
  zone09:[
    [-218,-480.399,'Take the break in the outer ring of granite.'],
    [-229,-489.75,'Line up the gaps in the two inner arcs.'],
    [-234,-490.5,'Face the cache latch from the south apron.']],
  zone10:[
    [180,-493,'Pass the toll booth at the gate pier.'],
    [180,-510,'Check the view of the banner between the stone walls.'],
    [180,-527,'Follow the open lane to the north gate.']],
  zone11:[
    [-249,-600,'Follow the east walk under the rune arch.'],
    [-320,-600,'Cross the dry apron between the two portal rings.'],
    [-312,-600,'Return through the same arch to reach the high trail.']],
  zone12:[
    [190,-592,'Approach the drawbridge between the two moat banks.'],
    [190,-613.5,'Cross the oak deck and pass through the south gate.'],
    [190,-629,'Check the banner sightline and the west turn.'],
    [190,-641,'Follow the center of the yard to the keep door.']],
  zone13:[
    [-260,-674,'Climb onto the flagstones at the saddle.'],
    [-260,-681,'Check how the paving meets the surrounding slope.'],
    [-265,-686,'Turn west for a view across the pass.']],
  zone14:[
    [275,-724,'Take the diagonal turn into the iron-clad west gate.'],
    [300,-724,'Look left for the racks along the north wall.'],
    [325,-724,'Follow the open yard to the east exit.']],
  zone15:[
    [-275,-834,'Cross the south porch without a raised sill.'],
    [-275,-843,'Look up at the curve of the limestone vault.'],
    [-275,-852,'Follow the daylight through the north porch.']],
  zone16:[
    [320,-783,'Step through the break in the basalt ring.'],
    [320,-800,'Check the route across the glowing fissures.'],
    [320,-817,'Leave through the opposite opening in the rim.']],
  zone17:[
    [-195,-954,'Enter beneath the stone arch and blue banners.'],
    [-195,-966,'Watch the snow lane through the broken vault.'],
    [-195,-978,'Check the ice clearance at the north opening.']],
  zone18:[
    [245,-931,'Enter the windbreak from the snowfield.'],
    [245,-942,'Compare the staggered hide screens on both sides.'],
    [245,-953,'Check the path out between the last baffles.']],
  zone19:[
    [-150,-1044,'Approach the granite shaft below the beacon.'],
    [-150,-1049,'Check the space beside the west stair.'],
    [-148,-1052,'Turn into the east bay beneath the gallery.']],
  zone20:[
    [220,-1042,'Enter through the broken sandstone drum.'],
    [220,-1060,'Check the sky above the lens and the clear center strip.'],
    [220,-1078,'Follow the rim opening toward the far snowfield.']]
}

function districtStop(d){
  const {id,focus,suggested_XZY,look_XZ,checks}=d.survey.construction.review
  const legs=walks[id].map(([x,z,caption])=>({x,z,upper:false,caption}))
  const approach=id==='zone11'?d.routes.find(r=>r.route_id==='11-3').points_XZ[1]:
    id==='zone12'?d.routes[0].points_XZ[0]:suggested_XZY
  const [x,z]=approach
  const [lookX,lookZ]=approach===suggested_XZY?look_XZ:[legs[0].x,legs[0].z]
  return {id,revision:'09.14.1',title:focus,zone:d.district,group:'Districts',
    x,z,lookX,lookZ,change:legs[0].caption,checks,
    reference:d.district+' · Player view and measured approach',legs}
}

export const districtStops=[...batch.districts,pilot.districts.find(d=>d?.district==='Widow Glen')]
  .map(districtStop).sort((a,b)=>a.id.localeCompare(b.id))
