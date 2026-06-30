/***************************************************************
 AI Crop Monitoring Platform
 Module 01 : Data Preprocessing
 Study Area : Varanasi District
 Version : 4.0
 Author : Pushkkal Gupta
***************************************************************/

//======================================================
// CONFIGURATION
//======================================================

var CONFIG = {

COUNTRY : 'India',

STATE : 'Uttar Pradesh',

DISTRICT : 'Varanasi',

DAYS_BACK : 30,

MAX_CLOUD : 20,

MAP_ZOOM : 10,

SCALE : 10

};

//======================================================
// DATE RANGE
//======================================================

var END_DATE = ee.Date(Date.now());

var START_DATE =
END_DATE.advance(
-CONFIG.DAYS_BACK,
'day'
);

print('Start Date',START_DATE);

print('End Date',END_DATE);

//======================================================
// LOAD STUDY AREA
//======================================================

var districts =
ee.FeatureCollection(
'FAO/GAUL/2015/level2'
);

var district =
districts
.filter(
ee.Filter.eq(
'ADM0_NAME',
CONFIG.COUNTRY
)
)
.filter(
ee.Filter.eq(
'ADM1_NAME',
CONFIG.STATE
)
)
.filter(
ee.Filter.eq(
'ADM2_NAME',
CONFIG.DISTRICT
)
);

var aoi =
district.geometry();

//======================================================
// MAP
//======================================================

Map.centerObject(
district,
CONFIG.MAP_ZOOM
);

Map.addLayer(

district,

{
color:'red'
},

'District Boundary'

);

//======================================================
// AREA
//======================================================

var areaHa =
aoi.area()
.divide(10000);

print(
'Area (ha)',
areaHa
);

print(
'District',
district
);

print('Module 1 Started');
//======================================================
// PART 2 : SENTINEL-2 PREPROCESSING
//======================================================

print('----------------------------------------');
print('PART 2 : SENTINEL-2');
print('----------------------------------------');

//======================================================
// LOAD SENTINEL-2
//======================================================

var sentinel2 =
ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')

.filterBounds(aoi)

.filterDate(
START_DATE,
END_DATE
)

.filter(
ee.Filter.lt(
'CLOUDY_PIXEL_PERCENTAGE',
CONFIG.MAX_CLOUD
)
);

print(
'Sentinel-2 Collection',
sentinel2
);

print(
'Total Images',
sentinel2.size()
);

//======================================================
// CLOUD MASK FUNCTION
//======================================================

function maskS2(image){

var scl =
image.select('SCL');

var qa =
image.select('QA60');

var cloudBitMask =
1 << 10;

var cirrusBitMask =
1 << 11;

var qaMask =
qa.bitwiseAnd(cloudBitMask)
.eq(0)
.and(
qa.bitwiseAnd(cirrusBitMask)
.eq(0)
);

var sclMask =
scl.neq(3)
.and(scl.neq(8))
.and(scl.neq(9))
.and(scl.neq(10))
.and(scl.neq(11));

return image

.updateMask(qaMask)

.updateMask(sclMask)

.divide(10000)

.copyProperties(
image,
['system:time_start']
);

}

//======================================================
// APPLY CLOUD MASK
//======================================================

var cleanS2 =
sentinel2.map(maskS2);

print(
'Cloud Free Images',
cleanS2.size()
);

//======================================================
// MEDIAN COMPOSITE
//======================================================

var s2Composite =
cleanS2

.median()

.clip(aoi);

print(
'Sentinel-2 Composite',
s2Composite
);

//======================================================
// RGB
//======================================================

Map.addLayer(

s2Composite,

{

bands:[
'B4',
'B3',
'B2'
],

min:0,

max:0.30

},

'RGB Composite'

);

//======================================================
// FALSE COLOR
//======================================================

Map.addLayer(

s2Composite,

{

bands:[
'B8',
'B4',
'B3'
],

min:0,

max:0.40

},

'False Color',

false

);

//======================================================
// BAND INFORMATION
//======================================================

print(
'Band Names',
s2Composite.bandNames()
);

print(
'Projection',
s2Composite.projection()
);

print('Part 2 Completed Successfully');
//======================================================
// PART 3 : VEGETATION INDICES
//======================================================

print('----------------------------------------');
print('PART 3 : VEGETATION INDICES');
print('----------------------------------------');

//======================================================
// NDVI
//======================================================

var NDVI = s2Composite
.normalizedDifference(['B8','B4'])
.rename('NDVI');

//======================================================
// NDMI
//======================================================

var NDMI = s2Composite
.normalizedDifference(['B8','B11'])
.rename('NDMI');

//======================================================
// NDWI
//======================================================

var NDWI = s2Composite
.normalizedDifference(['B3','B8'])
.rename('NDWI');

//======================================================
// EVI
//======================================================

var EVI = s2Composite.expression(

'2.5*((NIR-RED)/(NIR+6*RED-7.5*BLUE+1))',

{

NIR:s2Composite.select('B8'),

RED:s2Composite.select('B4'),

BLUE:s2Composite.select('B2')

}

).rename('EVI');

//======================================================
// GNDVI
//======================================================

var GNDVI = s2Composite
.normalizedDifference(['B8','B3'])
.rename('GNDVI');

//======================================================
// SAVI
//======================================================

var SAVI = s2Composite.expression(

'1.5*((NIR-RED)/(NIR+RED+0.5))',

{

NIR:s2Composite.select('B8'),

RED:s2Composite.select('B4')

}

).rename('SAVI');

//======================================================
// MSAVI
//======================================================

var MSAVI = s2Composite.expression(

'(2*NIR+1-sqrt((2*NIR+1)*(2*NIR+1)-8*(NIR-RED)))/2',

{

NIR:s2Composite.select('B8'),

RED:s2Composite.select('B4')

}

).rename('MSAVI');

//======================================================
// NBR
//======================================================

var NBR = s2Composite
.normalizedDifference(['B8','B12'])
.rename('NBR');

//======================================================
// BSI
//======================================================

var BSI = s2Composite.expression(

'((SWIR+RED)-(NIR+BLUE))/((SWIR+RED)+(NIR+BLUE))',

{

SWIR:s2Composite.select('B11'),

RED:s2Composite.select('B4'),

NIR:s2Composite.select('B8'),

BLUE:s2Composite.select('B2')

}

).rename('BSI');

//======================================================
// NDRE (Professional Crop Index)
//======================================================

var NDRE = s2Composite
.normalizedDifference(['B8','B5'])
.rename('NDRE');

//======================================================
// VEGETATION STACK
//======================================================

var vegetationIndices = ee.Image.cat([

NDVI,

NDMI,

NDWI,

EVI,

GNDVI,

SAVI,

MSAVI,

NBR,

BSI,

NDRE

]);

print(
'Vegetation Indices',
vegetationIndices.bandNames()
);
//======================================================
// DISPLAY INDICES
//======================================================

Map.addLayer(
NDVI,
{
min:0,
max:1,
palette:['white','yellow','green']
},
'NDVI'
);

Map.addLayer(
NDMI,
{
min:-0.5,
max:0.5,
palette:['brown','yellow','blue']
},
'NDMI',
false
);

Map.addLayer(
NDWI,
{
min:-1,
max:1,
palette:['brown','white','blue']
},
'NDWI',
false
);

Map.addLayer(
EVI,
{
min:-1,
max:1,
palette:['brown','yellow','green']
},
'EVI',
false
);

Map.addLayer(
NDRE,
{
min:0,
max:1,
palette:['white','orange','darkgreen']
},
'NDRE',
false
);
print(
'Number of Vegetation Indices',
vegetationIndices.bandNames().size()
);

print('Part 3 Completed Successfully');
//======================================================
// PART 4 : DEM & TERRAIN
//======================================================

print('----------------------------------------');
print('PART 4 : DEM & TERRAIN');
print('----------------------------------------');

//======================================================
// LOAD DEM
//======================================================

var dem = ee.Image('USGS/SRTMGL1_003').clip(aoi);

//======================================================
// TERRAIN
//======================================================

var elevation = dem.rename('Elevation');

var terrain = ee.Algorithms.Terrain(dem);

var slope = terrain.select('slope').rename('Slope');

var aspect = terrain.select('aspect').rename('Aspect');

var hillshade = terrain.select('hillshade').rename('Hillshade');

//======================================================
// STACK
//======================================================

var terrainStack = ee.Image.cat([

elevation,

slope,

aspect,

hillshade

]);

print(
'Terrain Bands',
terrainStack.bandNames()
);
//======================================================
// DISPLAY
//======================================================

Map.addLayer(

elevation,

{
min:50,
max:150
},

'Elevation',

false

);

Map.addLayer(

slope,

{
min:0,
max:20
},

'Slope',

false

);

Map.addLayer(

aspect,

{
min:0,
max:360
},

'Aspect',

false

);

Map.addLayer(

hillshade,

{
min:0,
max:255
},

'Hillshade',

false

);

print('Terrain Completed');
//======================================================
// PART 4B : SENTINEL-1 SAR
//======================================================

print('----------------------------------------');
print('PART 4B : SENTINEL-1');
print('----------------------------------------');

//======================================================
// LOAD SENTINEL-1
//======================================================

var s1 = ee.ImageCollection('COPERNICUS/S1_GRD')

.filterBounds(aoi)

.filterDate(
START_DATE,
END_DATE
)

.filter(
ee.Filter.eq(
'instrumentMode',
'IW'
)
)

.filter(
ee.Filter.listContains(
'transmitterReceiverPolarisation',
'VV'
)
)

.filter(
ee.Filter.listContains(
'transmitterReceiverPolarisation',
'VH'
)
)

.filter(
ee.Filter.eq(
'resolution_meters',
10
)
);

print(
'Sentinel-1 Images',
s1.size()
);
//======================================================
// SAFE COMPOSITE
//======================================================

var s1Composite = ee.Image(

ee.Algorithms.If(

s1.size().gt(0),

s1.median().clip(aoi),

ee.Image.constant([0,0])

.rename(['VV','VH'])

.clip(aoi)

)

);

var VV = s1Composite.select('VV');

var VH = s1Composite.select('VH');

var VV_VH_Diff =

VV.subtract(VH)

.rename('VV_VH_Diff');
//======================================================
// SAR STACK
//======================================================

var sarStack = ee.Image.cat([

VV,

VH,

VV_VH_Diff

]);

print(
'SAR Bands',
sarStack.bandNames()
);
//======================================================
// DISPLAY
//======================================================

Map.addLayer(

VV,

{
min:-25,
max:0
},

'VV',

false

);

Map.addLayer(

VH,

{
min:-30,
max:-5
},

'VH',

false

);

Map.addLayer(

VV_VH_Diff,

{

min:0,

max:10,

palette:[

'blue',

'green',

'yellow',

'red'

]

},

'VV-VH Difference',

false

);

print('Part 4 Completed Successfully');
//======================================================
// PART 5 : WEATHER DATA
//======================================================

print('----------------------------------------');
print('PART 5 : WEATHER DATA');
print('----------------------------------------');

//======================================================
// CHIRPS RAINFALL
//======================================================

var chirps = ee.ImageCollection('UCSB-CHG/CHIRPS/DAILY')

.filterBounds(aoi)

.filterDate(
START_DATE,
END_DATE
);

print(
'CHIRPS Images',
chirps.size()
);

var rainfall = chirps

.sum()

.rename('Rainfall')

.clip(aoi);

//======================================================
// ERA5 TEMPERATURE
//======================================================

var era5 = ee.ImageCollection('ECMWF/ERA5_LAND/DAILY_AGGR')

.filterBounds(aoi)

.filterDate(
START_DATE,
END_DATE
);

print(
'ERA5 Images',
era5.size()
);

var temperature = era5

.select('temperature_2m')

.mean()

.subtract(273.15)

.rename('Temperature')

.clip(aoi);
//======================================================
// DISPLAY WEATHER
//======================================================

Map.addLayer(

rainfall,

{

min:0,

max:300,

palette:[

'white',

'cyan',

'blue',

'purple'

]

},

'Rainfall',

false

);

Map.addLayer(

temperature,

{

min:20,

max:45,

palette:[

'blue',

'cyan',

'green',

'yellow',

'orange',

'red'

]

},

'Temperature',

false

);
//======================================================
// SPECTRAL BANDS
//======================================================

var spectralBands = s2Composite.select([

'B2',

'B3',

'B4',

'B5',

'B6',

'B7',

'B8',

'B8A',

'B11',

'B12'

]);

print(
'Spectral Bands',
spectralBands.bandNames()
);
//======================================================
// FINAL FEATURE STACK
//======================================================

var featureStack = ee.Image.cat([

spectralBands,

vegetationIndices,

terrainStack,

sarStack,

rainfall,

temperature

]);

print(
'Feature Stack',
featureStack.bandNames()
);

print(
'Total Features',
featureStack.bandNames().size()
);
//======================================================
// CROPLAND MASK
//======================================================

var worldCover = ee.Image('ESA/WorldCover/v200/2021');

var croplandMask = worldCover

.select('Map')

.eq(40)

.selfMask()

.rename('Cropland');

//======================================================
// APPLY MASK
//======================================================

var cropFeatureStack =

featureStack.updateMask(croplandMask);

print(
'Crop Feature Stack',
cropFeatureStack
);

Map.addLayer(

cropFeatureStack,

{

bands:[
'B8',
'B4',
'B3'
],

min:0,

max:0.4

},

'Crop Feature Stack',

false

);

print('Part 5 Completed Successfully');
//======================================================
// PART 6 : STATISTICS
//======================================================

print('----------------------------------------');
print('PART 6 : STATISTICS');
print('----------------------------------------');

//======================================================
// FEATURE STACK STATISTICS
//======================================================

var featureStats = featureStack.reduceRegion({

reducer:ee.Reducer.mean(),

geometry:aoi,

scale:CONFIG.SCALE,

maxPixels:1e13,

bestEffort:true

});

print(
'Feature Statistics',
featureStats
);

//======================================================
// NDVI STATISTICS
//======================================================

var ndviStats = NDVI.reduceRegion({

reducer:

ee.Reducer.minMax()

.combine({

reducer2:ee.Reducer.mean(),

sharedInputs:true

})

.combine({

reducer2:ee.Reducer.stdDev(),

sharedInputs:true

}),

geometry:aoi,

scale:10,

maxPixels:1e13,

bestEffort:true

});

print(
'NDVI Statistics',
ndviStats
);

//======================================================
// RAINFALL
//======================================================

var rainfallStats = rainfall.reduceRegion({

reducer:ee.Reducer.mean(),

geometry:aoi,

scale:5566,

maxPixels:1e13,

bestEffort:true

});

print(
'Average Rainfall',
rainfallStats
);

//======================================================
// TEMPERATURE
//======================================================

var temperatureStats = temperature.reduceRegion({

reducer:ee.Reducer.mean(),

geometry:aoi,

scale:11132,

maxPixels:1e13,

bestEffort:true

});

print(
'Average Temperature',
temperatureStats
);
//======================================================
// CROPLAND AREA
//======================================================

var cropArea =

croplandMask

.multiply(
ee.Image.pixelArea()
)

.reduceRegion({

reducer:ee.Reducer.sum(),

geometry:aoi,

scale:10,

maxPixels:1e13,

bestEffort:true

});

print(
'Cropland Area (Sq.m)',
cropArea
);
//======================================================
// PROJECT SUMMARY
//======================================================

print('====================================');

print('MODULE 01 COMPLETED');

print('====================================');

print('District',CONFIG.DISTRICT);

print(
'Sentinel-2 Images',
sentinel2.size()
);

print(
'Cloud Free Images',
cleanS2.size()
);

print(
'Sentinel-1 Images',
s1.size()
);

print(
'Total AI Features',
featureStack.bandNames().size()
);

print('====================================');
//======================================================
// OUTPUT OBJECT
//======================================================

var OUTPUT = {

  district: district,
  aoi: aoi,

  s2Composite: s2Composite,

  featureStack: featureStack,
  cropFeatureStack: cropFeatureStack,

  NDVI: NDVI,
  NDMI: NDMI,
  NDWI: NDWI,

  rainfall: rainfall,
  temperature: temperature,

  CONFIG: CONFIG

};

exports.load = function () {
    return OUTPUT;
};