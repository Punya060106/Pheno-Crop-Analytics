/***************************************************************
 AI Crop Monitoring Platform
 Module 03 : AI Crop Health & Monitoring Dashboard
 Version   : 1.0
 Author    : Pushkkal Gupta

 Description:
 Loads Module 02 outputs and builds a professional
 AI Crop Health & Monitoring Dashboard with stress
 detection, health scoring, and crop-wise analytics.

 Structure:
   Part 01 - Load Module 02 & Initialize
   Part 02 - Crop Health Monitoring (NDVI/NDMI/NDWI per crop)
   Part 03 - Crop-wise Statistics
   Part 04 - AI Stress Detection
   Part 05 - Crop Health Dashboard
   Part 06 - AI Alerts & Recommendations
   Part 07 - Visualization
   Part 08 - Export
   Part 09 - Output Object
***************************************************************/

print('========================================');
print('MODULE 03 : AI CROP HEALTH DASHBOARD');
print('Version   : 1.0');
print('========================================');


//======================================================
// PART 01 : LOAD MODULE 02 & INITIALIZE
//======================================================

print('========================================');
print('PART 01 : LOAD MODULE 02');
print('========================================');


//------------------------------------------------------
// LOAD MODULE 02
//------------------------------------------------------

var mod02 = require(
  'users/pushkkal0201/pheno-crop-analytics:modules/02_Crop_Classification'
);

var data = mod02.load();


//------------------------------------------------------
// READ ALL EXPORTED OBJECTS
//------------------------------------------------------

// AOI
var district = data.district;
var aoi      = data.aoi;

// Config
var CONFIG   = data.CONFIG;

// Imagery
var s2Composite      = data.s2Composite;
var featureStack     = data.featureStack;
var cropFeatureStack = data.cropFeatureStack;

// Indices & Weather
var NDVI        = data.NDVI;
var NDMI        = data.NDMI;
var NDWI        = data.NDWI;
var rainfall    = data.rainfall;
var temperature = data.temperature;

// Classification
var classified  = data.classified;

// Crop Masks
var riceMap      = data.riceMap;
var wheatMap     = data.wheatMap;
var sugarcaneMap = data.sugarcaneMap;
var maizeMap     = data.maizeMap;
var gramMap      = data.gramMap;
var mustardMap   = data.mustardMap;
var vegetableMap = data.vegetableMap;
var fallowMap    = data.fallowMap;

// Area Statistics
var riceArea      = data.riceArea;
var wheatArea     = data.wheatArea;
var sugarcaneArea = data.sugarcaneArea;
var maizeArea     = data.maizeArea;
var gramArea      = data.gramArea;
var mustardArea   = data.mustardArea;
var vegetableArea = data.vegetableArea;
var fallowArea    = data.fallowArea;

// Accuracy
var overallAccuracy = data.overallAccuracy;
var kappa           = data.kappa;


//------------------------------------------------------
// CROP REGISTRY
// Central list — used throughout all parts.
// Add or remove crops here only; everything else updates.
//------------------------------------------------------

var CROPS = [
  { name: 'Rice',      id: 1, mask: riceMap,      area: riceArea,      color: '00FF00' },
  { name: 'Wheat',     id: 2, mask: wheatMap,     area: wheatArea,     color: 'FFFF00' },
  { name: 'Sugarcane', id: 3, mask: sugarcaneMap, area: sugarcaneArea, color: '800080' },
  { name: 'Maize',     id: 4, mask: maizeMap,     area: maizeArea,     color: 'FFA500' },
  { name: 'Gram',      id: 5, mask: gramMap,      area: gramArea,      color: '8B4513' },
  { name: 'Mustard',   id: 6, mask: mustardMap,   area: mustardArea,   color: 'FFD700' },
  { name: 'Vegetable', id: 7, mask: vegetableMap, area: vegetableArea, color: '0000FF' },
  { name: 'Fallow',    id: 8, mask: fallowMap,    area: fallowArea,    color: '808080' }
];

var CROP_PALETTE = CROPS.map(function(c) { return c.color; });


//------------------------------------------------------
// MAP INITIALIZATION
//------------------------------------------------------

Map.setOptions('SATELLITE');
Map.centerObject(district, 10);


//------------------------------------------------------
// BASE LAYERS
//------------------------------------------------------

Map.addLayer(district,    { color: 'red' },                            'District Boundary', true);
Map.addLayer(s2Composite, { bands:['B4','B3','B2'], min:0, max:0.30 }, 'Sentinel-2 RGB',    true);
Map.addLayer(classified,  { min:1, max:8, palette:CROP_PALETTE },      'Crop Classification', false);


//------------------------------------------------------
// VERIFY
//------------------------------------------------------

print('✓ Module 02 Loaded');
print('✓ AOI, Imagery, Indices, Masks Ready');
print('Overall Accuracy (Module 02)', overallAccuracy);
print('Kappa (Module 02)',            kappa);
print('Part 01 Completed Successfully');


//======================================================
// PART 02 : CROP HEALTH MONITORING
//======================================================

print('========================================');
print('PART 02 : CROP HEALTH MONITORING');
print('========================================');


//------------------------------------------------------
// HEALTH SCORE FORMULA
//
// Combines NDVI (vegetation vigour), NDMI (moisture),
// and NDWI (water content) into a single 0–100 index.
//
// Weights chosen to reflect agronomic importance:
//   NDVI  50% — primary indicator of crop greenness
//   NDMI  30% — moisture stress is the most common issue
//   NDWI  20% — surface water / irrigation availability
//
// Each index is rescaled from [-1,1] → [0,1] first,
// then weighted sum is multiplied by 100.
//------------------------------------------------------

var ndviNorm = NDVI.add(1).divide(2);   // [-1,1] → [0,1]
var ndmiNorm = NDMI.add(1).divide(2);
var ndwNorm  = NDWI.add(1).divide(2);

var healthScore = ndviNorm.multiply(0.50)
  .add(ndmiNorm.multiply(0.30))
  .add(ndwNorm.multiply(0.20))
  .multiply(100)
  .rename('healthScore')
  .clip(aoi);


//------------------------------------------------------
// PER-CROP HEALTH IMAGES
// Each is the healthScore masked to that crop's pixels.
//------------------------------------------------------

var cropHealthImages = CROPS.map(function(crop) {
  return healthScore.updateMask(crop.mask).rename(crop.name + '_health');
});


//------------------------------------------------------
// HEALTH CATEGORY THRESHOLDS
//   Healthy   : score >= 60
//   Moderate  : 40 <= score < 60
//   Stressed  : score < 40
//------------------------------------------------------

var healthyMask   = healthScore.gte(60);
var moderateMask  = healthScore.gte(40).and(healthScore.lt(60));
var stressedMask  = healthScore.lt(40);

var healthCategory = healthScore
  .where(healthyMask,  3)   // 3 = Healthy
  .where(moderateMask, 2)   // 2 = Moderate
  .where(stressedMask, 1)   // 1 = Stressed
  .rename('healthCategory')
  .clip(aoi);


//------------------------------------------------------
// CROP-MASKED INDICES
// Used in Part 03 for per-crop statistics.
// Mask each index to crop pixels only (excludes fallow/non-crop).
//------------------------------------------------------

var cropOnlyMask = classified.gte(1).and(classified.lte(7));  // exclude fallow (8)

var NDVI_crop = NDVI.updateMask(cropOnlyMask);
var NDMI_crop = NDMI.updateMask(cropOnlyMask);
var NDWI_crop = NDWI.updateMask(cropOnlyMask);
var temp_crop = temperature.updateMask(cropOnlyMask);
var rain_crop = rainfall.updateMask(cropOnlyMask);

print('✓ Health Score Computed (0-100)');
print('✓ Health Categories Defined');
print('✓ Crop-masked Indices Ready');
print('Part 02 Completed Successfully');


//======================================================
// PART 03 : CROP-WISE STATISTICS
//======================================================

print('========================================');
print('PART 03 : CROP-WISE STATISTICS');
print('========================================');


//------------------------------------------------------
// HELPER : mean of an image within a crop mask
// scale: 30m for fast console output (lazy for export)
//------------------------------------------------------

function meanStat(image, mask) {
  return image.updateMask(mask).reduceRegion({
    reducer   : ee.Reducer.mean(),
    geometry  : aoi,
    scale     : 30,
    maxPixels : 1e10
  });
}


//------------------------------------------------------
// BUILD STATISTICS TABLE
// One feature per crop with all metrics.
// Only the first band of each reduceRegion is used
// (.values().get(0)) to keep code generic.
//------------------------------------------------------

var cropStatistics = ee.FeatureCollection(
  CROPS.map(function(crop) {

    var ndviMean  = meanStat(NDVI,        crop.mask).values().get(0);
    var ndmiMean  = meanStat(NDMI,        crop.mask).values().get(0);
    var ndwiMean  = meanStat(NDWI,        crop.mask).values().get(0);
    var tempMean  = meanStat(temperature, crop.mask).values().get(0);
    var rainMean  = meanStat(rainfall,    crop.mask).values().get(0);
    var hsMean    = meanStat(healthScore, crop.mask).values().get(0);

    // Health status string from mean health score
    var status = ee.Algorithms.If(
      ee.Number(hsMean).gte(60), 'Healthy',
      ee.Algorithms.If(
        ee.Number(hsMean).gte(40), 'Moderate',
        'Stressed'
      )
    );

    return ee.Feature(null, {
      Crop          : crop.name,
      ClassID       : crop.id,
      Mean_NDVI     : ndviMean,
      Mean_NDMI     : ndmiMean,
      Mean_NDWI     : ndwiMean,
      Mean_Temp_C   : tempMean,
      Mean_Rain_mm  : rainMean,
      Health_Score  : hsMean,
      Health_Status : status,
      Area_ha       : crop.area
    });
  })
);

print('Crop-wise Statistics Table');
print(cropStatistics);

print('Part 03 Completed Successfully');


//======================================================
// PART 04 : AI STRESS DETECTION
//======================================================

print('========================================');
print('PART 04 : AI STRESS DETECTION');
print('========================================');


//------------------------------------------------------
// STRESS THRESHOLDS
// Derived from standard agronomic literature:
//   NDVI  < 0.3  → low vegetation / poor crop stand
//   NDMI  < 0.0  → moisture deficit (below field capacity)
//   NDWI  < 0.0  → water deficit
//   Temp  > 35°C → heat stress (critical for most Rabi/Kharif crops)
//   Rain  < 50mm → low rainfall (seasonal threshold)
//------------------------------------------------------

var THRESHOLDS = {
  NDVI_LOW  : 0.3,
  NDMI_LOW  : 0.0,
  NDWI_LOW  : 0.0,
  TEMP_HIGH : 35,
  RAIN_LOW  : 50
};


//------------------------------------------------------
// BINARY STRESS MASKS (1 = stressed, masked elsewhere)
//------------------------------------------------------

// Water stress: low NDWI AND low NDMI together
var waterStress = NDWI.lt(THRESHOLDS.NDWI_LOW)
  .and(NDMI.lt(THRESHOLDS.NDMI_LOW))
  .selfMask()
  .rename('waterStress')
  .clip(aoi);

// Heat stress: temperature above threshold
var heatStress = temperature.gt(THRESHOLDS.TEMP_HIGH)
  .selfMask()
  .rename('heatStress')
  .clip(aoi);

// Low vegetation: NDVI below threshold
var lowVegetation = NDVI.lt(THRESHOLDS.NDVI_LOW)
  .selfMask()
  .rename('lowVegetation')
  .clip(aoi);

// Moisture deficit: NDMI below threshold
var moistureDeficit = NDMI.lt(THRESHOLDS.NDMI_LOW)
  .selfMask()
  .rename('moistureDeficit')
  .clip(aoi);


//------------------------------------------------------
// COMBINED STRESS MAP
// Each pixel gets the count of stress types present (0–4).
// Higher value = more stress types coinciding = worse condition.
//------------------------------------------------------

var stressCount = NDWI.lt(THRESHOLDS.NDWI_LOW)
  .add(NDMI.lt(THRESHOLDS.NDMI_LOW))
  .add(NDVI.lt(THRESHOLDS.NDVI_LOW))
  .add(temperature.gt(THRESHOLDS.TEMP_HIGH))
  .rename('stressCount')
  .clip(aoi);

// Mask pixels with zero stress (clean crop areas)
var stressMap = stressCount.updateMask(stressCount.gt(0))
  .rename('stressMap');


//------------------------------------------------------
// CROP-SPECIFIC STRESS MASKS
// Only flag stress within classified crop pixels.
// Avoids false positives from roads, water, settlements.
//------------------------------------------------------

var waterStress_crop    = waterStress.updateMask(cropOnlyMask);
var heatStress_crop     = heatStress.updateMask(cropOnlyMask);
var lowVeg_crop         = lowVegetation.updateMask(cropOnlyMask);
var moistureDeficit_crop = moistureDeficit.updateMask(cropOnlyMask);
var stressMap_crop      = stressMap.updateMask(cropOnlyMask);


//------------------------------------------------------
// STRESS AREA STATISTICS (lazy — computed on export)
//------------------------------------------------------

var pixelArea = ee.Image.pixelArea().divide(10000);

function stressArea(mask) {
  return pixelArea.updateMask(mask).reduceRegion({
    reducer   : ee.Reducer.sum(),
    geometry  : aoi,
    scale     : CONFIG.SCALE,
    maxPixels : 1e10
  }).get('area');
}

var waterStressArea    = stressArea(waterStress_crop);
var heatStressArea     = stressArea(heatStress_crop);
var lowVegArea         = stressArea(lowVeg_crop);
var moistureDefArea    = stressArea(moistureDeficit_crop);

print('✓ Water Stress Map Generated');
print('✓ Heat Stress Map Generated');
print('✓ Low Vegetation Map Generated');
print('✓ Moisture Deficit Map Generated');
print('✓ Combined Stress Map Generated');
print('Part 04 Completed Successfully');


//======================================================
// PART 05 : CROP HEALTH DASHBOARD
//======================================================

print('========================================');
print('PART 05 : CROP HEALTH DASHBOARD');
print('========================================');


//------------------------------------------------------
// AREA BY HEALTH CATEGORY
// Grouped reducer: single pass, all 3 categories at once
//------------------------------------------------------

var healthAreaImage = pixelArea.addBands(healthCategory);

var healthAreaByCategory = healthAreaImage.reduceRegion({
  reducer   : ee.Reducer.sum().group({ groupField: 1, groupName: 'category' }),
  geometry  : aoi,
  scale     : 30,       // 30m for fast console output
  maxPixels : 1e10
});

print('Health Area by Category (30m preview, ha)');
print(healthAreaByCategory);


//------------------------------------------------------
// TOTAL CROP AREA (sum of all crop masks, excluding fallow)
//------------------------------------------------------

var totalCropArea = pixelArea.updateMask(cropOnlyMask).reduceRegion({
  reducer   : ee.Reducer.sum(),
  geometry  : aoi,
  scale     : 30,
  maxPixels : 1e10
}).get('area');

print('Total Crop Area (30m preview, ha)', totalCropArea);


//------------------------------------------------------
// DASHBOARD SUMMARY TABLE
// One row per crop with health score + status.
// Uses the same cropStatistics FC from Part 03.
//------------------------------------------------------

var dashboard = cropStatistics.select([
  'Crop',
  'Area_ha',
  'Health_Score',
  'Health_Status',
  'Mean_NDVI',
  'Mean_Temp_C',
  'Mean_Rain_mm'
]);

print('========================================');
print('AI CROP HEALTH DASHBOARD');
print('========================================');
print('Crop Health Summary Table');
print(dashboard);
print('========================================');
print('Part 05 Completed Successfully');


//======================================================
// PART 06 : AI ALERTS & RECOMMENDATIONS
//======================================================

print('========================================');
print('PART 06 : AI ALERTS & RECOMMENDATIONS');
print('========================================');


//------------------------------------------------------
// DISTRICT-LEVEL ALERT STATISTICS
// Single reduceRegion call with combined reducers.
// Returns mean of each variable over the entire AOI.
//------------------------------------------------------

var alertStats = ee.Image.cat([
  NDVI.rename('ndvi'),
  temperature.rename('temp'),
  rainfall.rename('rain'),
  NDMI.rename('ndmi'),
  NDWI.rename('ndwi')
]).reduceRegion({
  reducer   : ee.Reducer.mean(),
  geometry  : aoi,
  scale     : 30,
  maxPixels : 1e10
});

var meanNDVI = ee.Number(alertStats.get('ndvi'));
var meanTemp = ee.Number(alertStats.get('temp'));
var meanRain = ee.Number(alertStats.get('rain'));
var meanNDMI = ee.Number(alertStats.get('ndmi'));
var meanNDWI = ee.Number(alertStats.get('ndwi'));

print('District Mean NDVI',        meanNDVI);
print('District Mean Temperature', meanTemp);
print('District Mean Rainfall',    meanRain);
print('District Mean NDMI',        meanNDMI);
print('District Mean NDWI',        meanNDWI);


//------------------------------------------------------
// ALERT EVALUATION & RECOMMENDATIONS
//
// Each alert checks the district mean against a threshold.
// ee.Algorithms.If is used for server-side branching so
// results are available in both print and export.
//------------------------------------------------------

var alertNDVI = ee.Algorithms.If(
  meanNDVI.lt(THRESHOLDS.NDVI_LOW),
  '⚠ ALERT : Low NDVI (' + THRESHOLDS.NDVI_LOW + ') detected. ' +
  'Recommend: inspect crop stand, check sowing density, consider top-dressing fertilizer.',
  '✓ NDVI is within healthy range.'
);

var alertTemp = ee.Algorithms.If(
  meanTemp.gt(THRESHOLDS.TEMP_HIGH),
  '⚠ ALERT : High Temperature (>' + THRESHOLDS.TEMP_HIGH + '°C) detected. ' +
  'Recommend: increase irrigation frequency, apply mulching, monitor for heat-sensitive crops.',
  '✓ Temperature is within acceptable range.'
);

var alertRain = ee.Algorithms.If(
  meanRain.lt(THRESHOLDS.RAIN_LOW),
  '⚠ ALERT : Low Rainfall (<' + THRESHOLDS.RAIN_LOW + 'mm) detected. ' +
  'Recommend: activate supplemental irrigation, prioritize water for high-value crops.',
  '✓ Rainfall is adequate.'
);

var alertNDMI = ee.Algorithms.If(
  meanNDMI.lt(THRESHOLDS.NDMI_LOW),
  '⚠ ALERT : Moisture Deficit (NDMI < ' + THRESHOLDS.NDMI_LOW + ') detected. ' +
  'Recommend: schedule irrigation immediately, monitor wilting in susceptible crops.',
  '✓ Crop moisture is satisfactory.'
);

var alertNDWI = ee.Algorithms.If(
  meanNDWI.lt(THRESHOLDS.NDWI_LOW),
  '⚠ ALERT : Water Deficit (NDWI < ' + THRESHOLDS.NDWI_LOW + ') detected. ' +
  'Recommend: check canal/drip systems, prioritize water allocation to stressed zones.',
  '✓ Water availability is adequate.'
);

print('----------------------------------------');
print('AI ALERT SYSTEM');
print('----------------------------------------');
print(alertNDVI);
print(alertTemp);
print(alertRain);
print(alertNDMI);
print(alertNDWI);
print('----------------------------------------');


//------------------------------------------------------
// RECOMMENDATIONS TABLE (export-ready)
//------------------------------------------------------

var recommendations = ee.FeatureCollection([
  ee.Feature(null, { Indicator:'NDVI',        Threshold: THRESHOLDS.NDVI_LOW,  Mean: meanNDVI, Alert: alertNDVI }),
  ee.Feature(null, { Indicator:'Temperature', Threshold: THRESHOLDS.TEMP_HIGH, Mean: meanTemp, Alert: alertTemp }),
  ee.Feature(null, { Indicator:'Rainfall',    Threshold: THRESHOLDS.RAIN_LOW,  Mean: meanRain, Alert: alertRain }),
  ee.Feature(null, { Indicator:'NDMI',        Threshold: THRESHOLDS.NDMI_LOW,  Mean: meanNDMI, Alert: alertNDMI }),
  ee.Feature(null, { Indicator:'NDWI',        Threshold: THRESHOLDS.NDWI_LOW,  Mean: meanNDWI, Alert: alertNDWI })
]);

print('Recommendations Table');
print(recommendations);
print('Part 06 Completed Successfully');


//======================================================
// PART 07 : VISUALIZATION
//======================================================

print('========================================');
print('PART 07 : VISUALIZATION');
print('========================================');


//------------------------------------------------------
// NDVI
//------------------------------------------------------

Map.addLayer(NDVI, {
  min: 0, max: 1,
  palette: ['red','orange','yellow','yellowgreen','green']
}, 'NDVI', false);


//------------------------------------------------------
// NDMI
//------------------------------------------------------

Map.addLayer(NDMI, {
  min: -1, max: 1,
  palette: ['brown','orange','yellow','cyan','blue']
}, 'NDMI', false);


//------------------------------------------------------
// NDWI
//------------------------------------------------------

Map.addLayer(NDWI, {
  min: -1, max: 1,
  palette: ['white','lightblue','cyan','blue','darkblue']
}, 'NDWI', false);


//------------------------------------------------------
// HEALTH SCORE
//------------------------------------------------------

Map.addLayer(healthScore, {
  min: 0, max: 100,
  palette: ['red','orange','yellow','lightgreen','green']
}, 'Health Score (0-100)', true);


//------------------------------------------------------
// HEALTH CATEGORY
//------------------------------------------------------

Map.addLayer(healthCategory, {
  min: 1, max: 3,
  palette: ['red','orange','green']
}, 'Health Category (1=Stressed 2=Moderate 3=Healthy)', false);


//------------------------------------------------------
// STRESS MAPS
//------------------------------------------------------

Map.addLayer(stressMap_crop, {
  min: 1, max: 4,
  palette: ['yellow','orange','red','darkred']
}, 'Combined Stress Map', false);

Map.addLayer(waterStress_crop,     { palette:['blue'] },    'Water Stress',    false);
Map.addLayer(heatStress_crop,      { palette:['red'] },     'Heat Stress',     false);
Map.addLayer(lowVeg_crop,          { palette:['orange'] },  'Low Vegetation',  false);
Map.addLayer(moistureDeficit_crop, { palette:['brown'] },   'Moisture Deficit',false);


//------------------------------------------------------
// TEMPERATURE & RAINFALL
//------------------------------------------------------

Map.addLayer(temperature, {
  min: 20, max: 40,
  palette: ['blue','cyan','yellow','orange','red']
}, 'Temperature (°C)', false);

Map.addLayer(rainfall, {
  min: 0, max: 300,
  palette: ['white','cyan','blue','purple']
}, 'Rainfall (mm)', false);


//------------------------------------------------------
// CROP CLASSIFICATION
//------------------------------------------------------

Map.addLayer(classified, {
  min: 1, max: 8,
  palette: CROP_PALETTE
}, 'Crop Classification', false);


print('✓ All visualization layers added');
print('Part 07 Completed Successfully');


//======================================================
// PART 08 : EXPORT
//======================================================

print('========================================');
print('PART 08 : EXPORT');
print('========================================');

var EXPORT_FOLDER = CONFIG.EXPORT_FOLDER;
var EXPORT_SCALE  = CONFIG.SCALE;
var EXPORT_CRS    = 'EPSG:32644';


//------------------------------------------------------
// EXPORT 1 : Health Score Raster
//------------------------------------------------------

Export.image.toDrive({
  image          : healthScore,
  description    : 'Crop_Health_Score',
  folder         : EXPORT_FOLDER,
  fileNamePrefix : 'health_score',
  region         : aoi,
  scale          : EXPORT_SCALE,
  maxPixels      : 1e13,
  crs            : EXPORT_CRS
});


//------------------------------------------------------
// EXPORT 2 : Health Category Raster (1/2/3)
//------------------------------------------------------

Export.image.toDrive({
  image          : healthCategory,
  description    : 'Crop_Health_Category',
  folder         : EXPORT_FOLDER,
  fileNamePrefix : 'health_category',
  region         : aoi,
  scale          : EXPORT_SCALE,
  maxPixels      : 1e13,
  crs            : EXPORT_CRS
});


//------------------------------------------------------
// EXPORT 3 : Combined Stress Map
//------------------------------------------------------

Export.image.toDrive({
  image          : stressMap_crop,
  description    : 'Crop_Stress_Map',
  folder         : EXPORT_FOLDER,
  fileNamePrefix : 'stress_map',
  region         : aoi,
  scale          : EXPORT_SCALE,
  maxPixels      : 1e13,
  crs            : EXPORT_CRS
});


//------------------------------------------------------
// EXPORT 4 : Crop Statistics CSV
//------------------------------------------------------

Export.table.toDrive({
  collection  : cropStatistics,
  description : 'Crop_Statistics',
  folder      : EXPORT_FOLDER,
  fileFormat  : 'CSV'
});


//------------------------------------------------------
// EXPORT 5 : Recommendations / Alerts CSV
//------------------------------------------------------

Export.table.toDrive({
  collection  : recommendations,
  description : 'AI_Alerts_Recommendations',
  folder      : EXPORT_FOLDER,
  fileFormat  : 'CSV'
});


//------------------------------------------------------
// EXPORT 6 : Dashboard Summary CSV
//------------------------------------------------------

Export.table.toDrive({
  collection  : dashboard,
  description : 'Crop_Health_Dashboard',
  folder      : EXPORT_FOLDER,
  fileFormat  : 'CSV'
});


print('✓ Health Score Raster       → Drive');
print('✓ Health Category Raster    → Drive');
print('✓ Stress Map Raster         → Drive');
print('✓ Crop Statistics CSV       → Drive');
print('✓ AI Alerts CSV             → Drive');
print('✓ Dashboard Summary CSV     → Drive');
print('Part 08 Completed Successfully');


//======================================================
// PART 09 : OUTPUT OBJECT
//======================================================

print('========================================');
print('PART 09 : OUTPUT OBJECT');
print('========================================');


var OUTPUT = {

  // ── AOI ──────────────────────────────────────────
  district              : district,
  aoi                   : aoi,

  // ── Imagery & Indices ────────────────────────────
  s2Composite           : s2Composite,
  NDVI                  : NDVI,
  NDMI                  : NDMI,
  NDWI                  : NDWI,
  temperature           : temperature,
  rainfall              : rainfall,

  // ── Classification (from Module 02) ──────────────
  classified            : classified,

  // ── Crop Masks ───────────────────────────────────
  riceMap               : riceMap,
  wheatMap              : wheatMap,
  sugarcaneMap          : sugarcaneMap,
  maizeMap              : maizeMap,
  gramMap               : gramMap,
  mustardMap            : mustardMap,
  vegetableMap          : vegetableMap,
  fallowMap             : fallowMap,

  // ── Health Analysis ──────────────────────────────
  healthScore           : healthScore,
  healthCategory        : healthCategory,
  healthAreaByCategory  : healthAreaByCategory,
  totalCropArea         : totalCropArea,

  // ── Stress Detection ─────────────────────────────
  stressMap             : stressMap_crop,
  waterStress           : waterStress_crop,
  heatStress            : heatStress_crop,
  lowVegetation         : lowVeg_crop,
  moistureDeficit       : moistureDeficit_crop,
  waterStressArea       : waterStressArea,
  heatStressArea        : heatStressArea,
  lowVegArea            : lowVegArea,
  moistureDefArea       : moistureDefArea,

  // ── Statistics & Dashboard ───────────────────────
  cropStatistics        : cropStatistics,
  dashboard             : dashboard,

  // ── Alerts ───────────────────────────────────────
  recommendations       : recommendations,
  alertNDVI             : alertNDVI,
  alertTemp             : alertTemp,
  alertRain             : alertRain,
  alertNDMI             : alertNDMI,
  alertNDWI             : alertNDWI,

  // ── Area Statistics ──────────────────────────────
  riceArea              : riceArea,
  wheatArea             : wheatArea,
  sugarcaneArea         : sugarcaneArea,
  maizeArea             : maizeArea,
  gramArea              : gramArea,
  mustardArea           : mustardArea,
  vegetableArea         : vegetableArea,
  fallowArea            : fallowArea,

  // ── Accuracy (from Module 02) ────────────────────
  overallAccuracy       : overallAccuracy,
  kappa                 : kappa,

  // ── Config ───────────────────────────────────────
  CONFIG                : CONFIG,
  CROPS                 : CROPS,
  THRESHOLDS            : THRESHOLDS

};

exports.load = function() { return OUTPUT; };


//------------------------------------------------------
// FINAL SUMMARY
//------------------------------------------------------

print('========================================');
print('MODULE 03 COMPLETED SUCCESSFULLY');
print('========================================');
print('✓ Part 01 - Module 02 Loaded');
print('✓ Part 02 - Crop Health Monitoring');
print('✓ Part 03 - Crop-wise Statistics');
print('✓ Part 04 - AI Stress Detection');
print('✓ Part 05 - Health Dashboard');
print('✓ Part 06 - AI Alerts & Recommendations');
print('✓ Part 07 - Visualization');
print('✓ Part 08 - Exports Submitted');
print('✓ Part 09 - Output Ready for Module 04');
print('========================================');
print('Ready for Module 04 Import');
print('========================================');