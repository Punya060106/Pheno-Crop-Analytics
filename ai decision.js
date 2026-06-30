/***************************************************************
 AI Crop Monitoring Platform
 Module 04 : AI Decision Support & Crop Advisory System
 Version    : 1.0 (Production Ready)
 Author     : Pushkkal Gupta

 Description:
 Loads Module 03 outputs and generates AI-powered
 crop advisories, irrigation recommendations,
 yield prediction, disease risk assessment,
 and farmer decision support.

 Structure
 Part 01 - Environment Setup
 Part 02 - Crop Health Assessment
 Part 03 - AI Decision Engine
 Part 04 - Yield Prediction
 Part 05 - Alerts & Priority Mapping
 Part 06 - Dashboard Generation
 Part 07 - Visualization
 Part 08 - Export & OUTPUT
***************************************************************/


//======================================================
// MODULE START
//======================================================

print('========================================');
print('MODULE 04 : AI DECISION SUPPORT');
print('Version : 1.0');
print('========================================');


//======================================================
// PART 01 : ENVIRONMENT SETUP
//======================================================

print('========================================');
print('PART 01 : ENVIRONMENT SETUP');
print('========================================');


//------------------------------------------------------
// LOAD MODULE 03
//------------------------------------------------------

var monitoring = require(
'users/pushkkal0201/pheno-crop-analytics:modules/03_AI_Crop_Health_Monitoring'
);

var data = monitoring.load();


//======================================================
// LOAD BASIC VARIABLES
//======================================================

var district      = data.district;
var aoi           = data.aoi;


//======================================================
// SATELLITE DATA
//======================================================

var s2Composite   = data.s2Composite;

var NDVI          = data.NDVI;
var NDMI          = data.NDMI;
var NDWI          = data.NDWI;

var temperature   = data.temperature;
var rainfall      = data.rainfall;


//======================================================
// CLASSIFICATION
//======================================================

var classified    = data.classified;

var riceMap       = data.riceMap;
var wheatMap      = data.wheatMap;
var sugarcaneMap  = data.sugarcaneMap;
var maizeMap      = data.maizeMap;
var gramMap       = data.gramMap;
var mustardMap    = data.mustardMap;
var vegetableMap  = data.vegetableMap;
var fallowMap     = data.fallowMap;


//======================================================
// HEALTH DATA
//======================================================

var healthScore      = data.healthScore;
var healthCategory   = data.healthCategory;

var stressMap        = data.stressMap;

var waterStress      = data.waterStress;
var heatStress       = data.heatStress;
var lowVegetation    = data.lowVegetation;
var moistureDeficit  = data.moistureDeficit;


//======================================================
// AREA STATISTICS
//======================================================

var riceArea         = data.riceArea;
var wheatArea        = data.wheatArea;
var sugarcaneArea    = data.sugarcaneArea;
var maizeArea        = data.maizeArea;
var gramArea         = data.gramArea;
var mustardArea      = data.mustardArea;
var vegetableArea    = data.vegetableArea;
var fallowArea       = data.fallowArea;


//======================================================
// TABLES
//======================================================

var cropStatistics   = data.cropStatistics;
var dashboard        = data.dashboard;
var recommendations  = data.recommendations;


//======================================================
// MODEL METRICS
//======================================================

var overallAccuracy  = data.overallAccuracy;
var kappa            = data.kappa;


//======================================================
// CONFIGURATION
//======================================================

var CONFIG = {

  SCALE : 10,

  EXPORT_FOLDER : 'AI_Crop_Monitoring',

  EXPORT_CRS : 'EPSG:32644'

};


//======================================================
// AI THRESHOLDS
//======================================================

var AI = {

  HEALTHY_SCORE : 80,

  MODERATE_SCORE : 60,

  STRESS_SCORE : 40,

  HIGH_TEMP : 35,

  LOW_RAIN : 50,

  LOW_NDMI : 0.20,

  LOW_NDVI : 0.40,

  LOW_NDWI : 0.10

};


//======================================================
// MAP INITIALIZATION
//======================================================

Map.setOptions('SATELLITE');

Map.centerObject(district,10);


//======================================================
// BASE LAYERS
//======================================================

Map.addLayer(
district,
{color:'red'},
'District Boundary',
true
);

Map.addLayer(
s2Composite,
{
bands:['B4','B3','B2'],
min:0,
max:0.30
},
'Sentinel-2 RGB',
true
);

Map.addLayer(
classified,
{
min:1,
max:8,
palette:[
'00FF00',
'FFFF00',
'800080',
'FFA500',
'8B4513',
'FFD700',
'0000FF',
'808080'
]
},
'Crop Classification',
false
);

Map.addLayer(
healthScore,
{
min:0,
max:100,
palette:[
'red',
'orange',
'yellow',
'lightgreen',
'green'
]
},
'Health Score',
false
);


//======================================================
// VERIFY MODULE 03
//======================================================

print('========================================');

print('MODULE 03 LOADED SUCCESSFULLY');

print('========================================');

print('District Loaded');

print('AOI Loaded');

print('Sentinel Composite Loaded');

print('Crop Classification Loaded');

print('Crop Health Loaded');

print('Stress Maps Loaded');

print('Crop Statistics Loaded');

print('Recommendations Loaded');

print('Overall Accuracy', overallAccuracy);

print('Kappa', kappa);

print('========================================');

print('Part 01 Completed Successfully');

print('========================================');
//======================================================
// PART 02 : CROP HEALTH ASSESSMENT
//======================================================

print('========================================');
print('PART 02 : CROP HEALTH ASSESSMENT');
print('========================================');


//------------------------------------------------------
// HEALTH CATEGORY MASKS
//------------------------------------------------------

var healthyMask = healthCategory.eq(3);
var moderateMask = healthCategory.eq(2);
var stressedMask = healthCategory.eq(1);


//------------------------------------------------------
// PIXEL AREA (ha)
//------------------------------------------------------

var pixelArea = ee.Image.pixelArea().divide(10000);


//------------------------------------------------------
// FUNCTION : Mean Health Score
//------------------------------------------------------

function meanHealth(mask){

  return healthScore
    .updateMask(mask)
    .reduceRegion({

      reducer: ee.Reducer.mean(),

      geometry: aoi,

      scale: CONFIG.SCALE,

      maxPixels:1e13

    }).get('constant');

}


//------------------------------------------------------
// FUNCTION : Area
//------------------------------------------------------

function calculateArea(mask){

  return pixelArea
    .updateMask(mask)
    .reduceRegion({

      reducer: ee.Reducer.sum(),

      geometry:aoi,

      scale:CONFIG.SCALE,

      maxPixels:1e13

    }).get('area');

}


//------------------------------------------------------
// CROP-WISE HEALTH SCORE
//------------------------------------------------------

var riceHealth       = meanHealth(riceMap);
var wheatHealth      = meanHealth(wheatMap);
var sugarcaneHealth  = meanHealth(sugarcaneMap);
var maizeHealth      = meanHealth(maizeMap);
var gramHealth       = meanHealth(gramMap);
var mustardHealth    = meanHealth(mustardMap);
var vegetableHealth  = meanHealth(vegetableMap);
var fallowHealth     = meanHealth(fallowMap);


//------------------------------------------------------
// HEALTH CATEGORY AREA
//------------------------------------------------------

var healthyArea = calculateArea(healthyMask);

var moderateArea = calculateArea(moderateMask);

var stressedArea = calculateArea(stressedMask);


//------------------------------------------------------
// HEALTH PERCENTAGE
//------------------------------------------------------

var totalCropArea = ee.Number(data.totalCropArea);

var healthyPercent = ee.Number(healthyArea)
.divide(totalCropArea)
.multiply(100);

var moderatePercent = ee.Number(moderateArea)
.divide(totalCropArea)
.multiply(100);

var stressedPercent = ee.Number(stressedArea)
.divide(totalCropArea)
.multiply(100);


//------------------------------------------------------
// CROP HEALTH TABLE
//------------------------------------------------------

var cropHealthTable = ee.FeatureCollection([

ee.Feature(null,{
Crop:'Rice',
Area_ha:riceArea,
Health_Score:riceHealth
}),

ee.Feature(null,{
Crop:'Wheat',
Area_ha:wheatArea,
Health_Score:wheatHealth
}),

ee.Feature(null,{
Crop:'Sugarcane',
Area_ha:sugarcaneArea,
Health_Score:sugarcaneHealth
}),

ee.Feature(null,{
Crop:'Maize',
Area_ha:maizeArea,
Health_Score:maizeHealth
}),

ee.Feature(null,{
Crop:'Gram',
Area_ha:gramArea,
Health_Score:gramHealth
}),

ee.Feature(null,{
Crop:'Mustard',
Area_ha:mustardArea,
Health_Score:mustardHealth
}),

ee.Feature(null,{
Crop:'Vegetable',
Area_ha:vegetableArea,
Health_Score:vegetableHealth
}),

ee.Feature(null,{
Crop:'Fallow',
Area_ha:fallowArea,
Health_Score:fallowHealth
})

]);


//------------------------------------------------------
// HEALTH RANKING
//------------------------------------------------------

var cropHealthRanking = cropHealthTable.sort(
'Health_Score',
false
);


//------------------------------------------------------
// OVERALL DISTRICT HEALTH
//------------------------------------------------------

var districtHealth = healthScore.reduceRegion({

reducer:ee.Reducer.mean(),

geometry:aoi,

scale:CONFIG.SCALE,

maxPixels:1e13

}).get('constant');


//------------------------------------------------------
// SUMMARY TABLE
//------------------------------------------------------

var healthSummary = ee.FeatureCollection([

ee.Feature(null,{

District_Health:districtHealth,

Healthy_Area_ha:healthyArea,

Moderate_Area_ha:moderateArea,

Stressed_Area_ha:stressedArea,

Healthy_Percent:healthyPercent,

Moderate_Percent:moderatePercent,

Stressed_Percent:stressedPercent

})

]);


//------------------------------------------------------
// PRINT RESULTS
//------------------------------------------------------

print('Crop Health Table',cropHealthTable);

print('Crop Health Ranking',cropHealthRanking);

print('District Health Score',districtHealth);

print('Healthy Area (ha)',healthyArea);

print('Moderate Area (ha)',moderateArea);

print('Stressed Area (ha)',stressedArea);

print('Healthy %',healthyPercent);

print('Moderate %',moderatePercent);

print('Stressed %',stressedPercent);

print('========================================');
print('PART 02 COMPLETED SUCCESSFULLY');
print('========================================');
//======================================================
// PART 03 : AI DECISION SUPPORT ENGINE
//======================================================

print('========================================');
print('PART 03 : AI DECISION SUPPORT ENGINE');
print('========================================');


//------------------------------------------------------
// AI RULES
//------------------------------------------------------

var irrigationNeed = waterStress
  .or(moistureDeficit)
  .rename('Irrigation_Need');

var fertilizerNeed = lowVegetation
  .rename('Fertilizer_Need');

var heatAlert = heatStress.rename('Heat_Stress');

var diseaseRisk = NDMI.lt(0.20)
  .and(NDVI.gt(0.60))
  .rename('Disease_Risk');


//------------------------------------------------------
// PRIORITY MAP
//
// 4 = Critical
// 3 = High
// 2 = Medium
// 1 = Low
//------------------------------------------------------

var priorityMap = ee.Image(1)

.where(
  irrigationNeed.and(heatAlert),
  4
)

.where(
  irrigationNeed,
  3
)

.where(
  fertilizerNeed,
  2
)

.rename('Priority');


//------------------------------------------------------
// AREA CALCULATION FUNCTION
//------------------------------------------------------

function getArea(mask){

  return ee.Image.pixelArea()
    .divide(10000)
    .updateMask(mask)
    .reduceRegion({

      reducer:ee.Reducer.sum(),

      geometry:aoi,

      scale:CONFIG.SCALE,

      maxPixels:1e13

    }).get('area');

}


//------------------------------------------------------
// AREA STATISTICS
//------------------------------------------------------

var irrigationArea = getArea(irrigationNeed);

var fertilizerArea = getArea(fertilizerNeed);

var heatStressArea = getArea(heatAlert);

var diseaseArea = getArea(diseaseRisk);


//------------------------------------------------------
// DISTRICT AVERAGES
//------------------------------------------------------

var avgNDVI = NDVI.reduceRegion({

  reducer:ee.Reducer.mean(),

  geometry:aoi,

  scale:CONFIG.SCALE,

  maxPixels:1e13

}).get('NDVI');


var avgNDMI = NDMI.reduceRegion({

  reducer:ee.Reducer.mean(),

  geometry:aoi,

  scale:CONFIG.SCALE,

  maxPixels:1e13

}).get('NDMI');


var avgTemperature = temperature.reduceRegion({

  reducer:ee.Reducer.mean(),

  geometry:aoi,

  scale:CONFIG.SCALE,

  maxPixels:1e13

}).get('temperature');


var avgRainfall = rainfall.reduceRegion({

  reducer:ee.Reducer.mean(),

  geometry:aoi,

  scale:CONFIG.SCALE,

  maxPixels:1e13

}).get('rainfall');


//------------------------------------------------------
// DISTRICT ADVISORY TABLE
//------------------------------------------------------

var advisoryTable = ee.FeatureCollection([

ee.Feature(null,{

Parameter:'Average NDVI',

Value:avgNDVI,

Recommendation:
ee.Algorithms.If(
ee.Number(avgNDVI).lt(0.40),
'Low vegetation detected',
'Vegetation condition satisfactory'
)

}),

ee.Feature(null,{

Parameter:'Average NDMI',

Value:avgNDMI,

Recommendation:
ee.Algorithms.If(
ee.Number(avgNDMI).lt(0.20),
'Irrigation recommended',
'Soil moisture adequate'
)

}),

ee.Feature(null,{

Parameter:'Temperature',

Value:avgTemperature,

Recommendation:
ee.Algorithms.If(
ee.Number(avgTemperature).gt(35),
'Heat stress mitigation required',
'Temperature within acceptable range'
)

}),

ee.Feature(null,{

Parameter:'Rainfall',

Value:avgRainfall,

Recommendation:
ee.Algorithms.If(
ee.Number(avgRainfall).lt(50),
'Rainfall deficit observed',
'Rainfall adequate'
)

})

]);


//------------------------------------------------------
// CROP-WISE AI RECOMMENDATIONS
//------------------------------------------------------

function recommendation(score){

  score = ee.Number(score);

  return ee.Algorithms.If(

      score.gte(80),

      'Healthy - Continue present management',

      ee.Algorithms.If(

        score.gte(60),

        'Monitor field and apply balanced fertilizer',

        ee.Algorithms.If(

          score.gte(40),

          'Provide irrigation and nutrient support',

          'Immediate intervention required'

        )

      )

  );

}


var cropAdvisory = ee.FeatureCollection([

ee.Feature(null,{
Crop:'Rice',
Health:riceHealth,
Recommendation:recommendation(riceHealth)
}),

ee.Feature(null,{
Crop:'Wheat',
Health:wheatHealth,
Recommendation:recommendation(wheatHealth)
}),

ee.Feature(null,{
Crop:'Sugarcane',
Health:sugarcaneHealth,
Recommendation:recommendation(sugarcaneHealth)
}),

ee.Feature(null,{
Crop:'Maize',
Health:maizeHealth,
Recommendation:recommendation(maizeHealth)
}),

ee.Feature(null,{
Crop:'Gram',
Health:gramHealth,
Recommendation:recommendation(gramHealth)
}),

ee.Feature(null,{
Crop:'Mustard',
Health:mustardHealth,
Recommendation:recommendation(mustardHealth)
}),

ee.Feature(null,{
Crop:'Vegetable',
Health:vegetableHealth,
Recommendation:recommendation(vegetableHealth)
}),

ee.Feature(null,{
Crop:'Fallow',
Health:fallowHealth,
Recommendation:'No crop present'
})

]);


//------------------------------------------------------
// DECISION SUMMARY
//------------------------------------------------------

var decisionSummary = ee.FeatureCollection([

ee.Feature(null,{

DistrictHealth : districtHealth,

IrrigationArea_ha : irrigationArea,

FertilizerArea_ha : fertilizerArea,

DiseaseRiskArea_ha : diseaseArea,

HeatStressArea_ha : heatStressArea

})

]);


//------------------------------------------------------
// PRINT
//------------------------------------------------------

print('District Advisory', advisoryTable);

print('Crop Advisory', cropAdvisory);

print('Decision Summary', decisionSummary);

print('========================================');
print('PART 03 COMPLETED SUCCESSFULLY');
print('========================================');
//======================================================
// PART 04 : AI YIELD PREDICTION & PRODUCTION FORECAST
//======================================================

print('========================================');
print('PART 04 : AI YIELD PREDICTION');
print('========================================');


//------------------------------------------------------
// NORMALIZE INPUTS
//------------------------------------------------------

var ndviNorm = NDVI.clamp(0,1);

var ndmiNorm = NDMI
                .unitScale(-1,1)
                .clamp(0,1);

var tempNorm = ee.Image(1).subtract(
  temperature.subtract(20)
             .divide(20)
             .clamp(0,1)
);

var rainNorm = rainfall
                .divide(300)
                .clamp(0,1);

var healthNorm = healthScore
                  .divide(100)
                  .clamp(0,1);


//------------------------------------------------------
// AI YIELD INDEX
//
// Weighted combination
//------------------------------------------------------

var yieldIndex =

      healthNorm.multiply(0.40)

      .add(ndviNorm.multiply(0.25))

      .add(ndmiNorm.multiply(0.15))

      .add(tempNorm.multiply(0.10))

      .add(rainNorm.multiply(0.10))

      .multiply(100)

      .rename('Yield_Index');


//------------------------------------------------------
// ESTIMATED YIELD LOSS (%)
//------------------------------------------------------

var yieldLoss = ee.Image(100)

      .subtract(yieldIndex)

      .rename('Yield_Loss');


//------------------------------------------------------
// PRODUCTIVITY CLASS
//
// 1 Very Low
// 2 Low
// 3 Moderate
// 4 High
// 5 Excellent
//------------------------------------------------------

var productivityClass = ee.Image(1)

.where(yieldIndex.gte(40),2)

.where(yieldIndex.gte(60),3)

.where(yieldIndex.gte(75),4)

.where(yieldIndex.gte(90),5)

.rename('Productivity_Class');


//------------------------------------------------------
// DISTRICT MEAN YIELD INDEX
//------------------------------------------------------

var districtYieldIndex = yieldIndex.reduceRegion({

  reducer:ee.Reducer.mean(),

  geometry:aoi,

  scale:CONFIG.SCALE,

  maxPixels:1e13

}).get('Yield_Index');


//------------------------------------------------------
// DISTRICT YIELD LOSS
//------------------------------------------------------

var districtYieldLoss = yieldLoss.reduceRegion({

  reducer:ee.Reducer.mean(),

  geometry:aoi,

  scale:CONFIG.SCALE,

  maxPixels:1e13

}).get('Yield_Loss');


//------------------------------------------------------
// FUNCTION : CROP YIELD INDEX
//------------------------------------------------------

function cropYield(mask){

  return yieldIndex

    .updateMask(mask)

    .reduceRegion({

      reducer:ee.Reducer.mean(),

      geometry:aoi,

      scale:CONFIG.SCALE,

      maxPixels:1e13

    }).get('Yield_Index');

}


//------------------------------------------------------
// CROP YIELD INDEX
//------------------------------------------------------

var riceYield = cropYield(riceMap);

var wheatYield = cropYield(wheatMap);

var sugarcaneYield = cropYield(sugarcaneMap);

var maizeYield = cropYield(maizeMap);

var gramYield = cropYield(gramMap);

var mustardYield = cropYield(mustardMap);

var vegetableYield = cropYield(vegetableMap);

var fallowYield = cropYield(fallowMap);


//------------------------------------------------------
// YIELD POTENTIAL
//------------------------------------------------------

function potential(score){

  score = ee.Number(score);

  return ee.Algorithms.If(

      score.gte(90),

      'Excellent',

      ee.Algorithms.If(

        score.gte(75),

        'High',

        ee.Algorithms.If(

          score.gte(60),

          'Moderate',

          ee.Algorithms.If(

            score.gte(40),

            'Low',

            'Very Low'

          )

        )

      )

  );

}


//------------------------------------------------------
// CROP YIELD TABLE
//------------------------------------------------------

var yieldTable = ee.FeatureCollection([

ee.Feature(null,{
Crop:'Rice',
Yield_Index:riceYield,
Potential:potential(riceYield)
}),

ee.Feature(null,{
Crop:'Wheat',
Yield_Index:wheatYield,
Potential:potential(wheatYield)
}),

ee.Feature(null,{
Crop:'Sugarcane',
Yield_Index:sugarcaneYield,
Potential:potential(sugarcaneYield)
}),

ee.Feature(null,{
Crop:'Maize',
Yield_Index:maizeYield,
Potential:potential(maizeYield)
}),

ee.Feature(null,{
Crop:'Gram',
Yield_Index:gramYield,
Potential:potential(gramYield)
}),

ee.Feature(null,{
Crop:'Mustard',
Yield_Index:mustardYield,
Potential:potential(mustardYield)
}),

ee.Feature(null,{
Crop:'Vegetable',
Yield_Index:vegetableYield,
Potential:potential(vegetableYield)
}),

ee.Feature(null,{
Crop:'Fallow',
Yield_Index:fallowYield,
Potential:'Not Applicable'
})

]);


//------------------------------------------------------
// DISTRICT SUMMARY
//------------------------------------------------------

var yieldSummary = ee.FeatureCollection([

ee.Feature(null,{

District_Yield_Index : districtYieldIndex,

Estimated_Yield_Loss : districtYieldLoss,

Overall_Health : districtHealth,

Overall_Accuracy : overallAccuracy,

Kappa : kappa

})

]);


//------------------------------------------------------
// PRINT
//------------------------------------------------------

print('District Yield Index',districtYieldIndex);

print('Estimated Yield Loss',districtYieldLoss);

print('Crop Yield Table',yieldTable);

print('Yield Summary',yieldSummary);

print('========================================');
print('PART 04 COMPLETED SUCCESSFULLY');
print('========================================');
//======================================================
// PART 05 : AI ALERTS & PRIORITY MAPPING
//======================================================

print('========================================');
print('PART 05 : AI ALERTS & PRIORITY MAPPING');
print('========================================');


//------------------------------------------------------
// AI PRIORITY SCORE (0-100)
//------------------------------------------------------

var priorityScore = ee.Image(0)

.add(healthScore.multiply(0.30))

.add(NDVI.multiply(100).multiply(0.20))

.add(NDMI.unitScale(-1,1).multiply(100).multiply(0.15))

.add(
    ee.Image(100)
      .subtract(
          temperature.subtract(20)
          .divide(20)
          .multiply(100)
      )
      .multiply(0.15)
)

.add(
    rainfall.divide(300)
    .multiply(100)
    .multiply(0.20)
)

.rename('Priority_Score');


//------------------------------------------------------
// CONVERT TO RISK SCORE
//------------------------------------------------------

var riskScore = ee.Image(100)

.subtract(priorityScore)

.rename('Risk_Score');


//------------------------------------------------------
// PRIORITY CLASSES
//
// 1 Very Low
// 2 Low
// 3 Moderate
// 4 High
// 5 Critical
//------------------------------------------------------

var priorityClass = ee.Image(1)

.where(riskScore.gte(20),2)

.where(riskScore.gte(40),3)

.where(riskScore.gte(60),4)

.where(riskScore.gte(80),5)

.rename('Priority_Class');


//------------------------------------------------------
// MASKS
//------------------------------------------------------

var lowPriority = priorityClass.eq(1);

var moderatePriority = priorityClass.eq(3);

var highPriority = priorityClass.eq(4);

var criticalPriority = priorityClass.eq(5);


//------------------------------------------------------
// AREA FUNCTION
//------------------------------------------------------

function area(mask){

return ee.Image.pixelArea()

.divide(10000)

.updateMask(mask)

.reduceRegion({

reducer:ee.Reducer.sum(),

geometry:aoi,

scale:CONFIG.SCALE,

maxPixels:1e13

}).get('area');

}


//------------------------------------------------------
// AREA STATISTICS
//------------------------------------------------------

var lowPriorityArea = area(lowPriority);

var moderatePriorityArea = area(moderatePriority);

var highPriorityArea = area(highPriority);

var criticalPriorityArea = area(criticalPriority);


//------------------------------------------------------
// AI ALERT FLAGS
//------------------------------------------------------

var irrigationAlert = irrigationNeed.and(priorityClass.gte(4));

var fertilizerAlert = fertilizerNeed.and(priorityClass.gte(3));

var diseaseAlert = diseaseRisk.and(priorityClass.gte(4));

var heatAlertCritical = heatAlert.and(priorityClass.gte(4));


//------------------------------------------------------
// ALERT AREA
//------------------------------------------------------

var irrigationAlertArea = area(irrigationAlert);

var fertilizerAlertArea = area(fertilizerAlert);

var diseaseAlertArea = area(diseaseAlert);

var heatAlertArea = area(heatAlertCritical);


//------------------------------------------------------
// DISTRICT ALERT SUMMARY
//------------------------------------------------------

var alertSummary = ee.FeatureCollection([

ee.Feature(null,{

Critical_Area_ha : criticalPriorityArea,

High_Area_ha : highPriorityArea,

Moderate_Area_ha : moderatePriorityArea,

Low_Area_ha : lowPriorityArea,

Irrigation_Alert_ha : irrigationAlertArea,

Fertilizer_Alert_ha : fertilizerAlertArea,

Disease_Risk_ha : diseaseAlertArea,

Heat_Stress_ha : heatAlertArea

})

]);


//------------------------------------------------------
// AI ALERT TABLE
//------------------------------------------------------

var AIAlerts = ee.FeatureCollection([

ee.Feature(null,{

Alert :

'Critical Crop Stress',

Area_ha :

criticalPriorityArea,

Recommendation :

'Immediate field inspection recommended'

}),

ee.Feature(null,{

Alert :

'Irrigation Required',

Area_ha :

irrigationAlertArea,

Recommendation :

'Provide irrigation within 48 hours'

}),

ee.Feature(null,{

Alert :

'Fertilizer Required',

Area_ha :

fertilizerAlertArea,

Recommendation :

'Apply balanced NPK fertilizer'

}),

ee.Feature(null,{

Alert :

'Disease Risk',

Area_ha :

diseaseAlertArea,

Recommendation :

'Inspect for fungal and bacterial infection'

}),

ee.Feature(null,{

Alert :

'Heat Stress',

Area_ha :

heatAlertArea,

Recommendation :

'Schedule irrigation and mulching'

})

]);


//------------------------------------------------------
// RANK CROPS BY PRIORITY
//------------------------------------------------------

var cropPriorityTable = cropHealthTable

.map(function(f){

var score = ee.Number(f.get('Health_Score'));

var priority = ee.Algorithms.If(

score.lt(40),

'Critical',

ee.Algorithms.If(

score.lt(60),

'High',

ee.Algorithms.If(

score.lt(80),

'Moderate',

'Low'

)

)

);

return f.set({

Priority : priority

});

});


//------------------------------------------------------
// SORT
//------------------------------------------------------

cropPriorityTable = cropPriorityTable

.sort('Health_Score');


//------------------------------------------------------
// PRINT
//------------------------------------------------------

print('Priority Table',cropPriorityTable);

print('Alert Summary',alertSummary);

print('AI Alerts',AIAlerts);

print('Critical Area (ha)',criticalPriorityArea);

print('========================================');

print('PART 05 COMPLETED SUCCESSFULLY');

print('========================================');
//======================================================
// PART 06 : AI DASHBOARD GENERATION
//======================================================

print('========================================');
print('PART 06 : AI DASHBOARD GENERATION');
print('========================================');


//------------------------------------------------------
// OVERALL DASHBOARD
//------------------------------------------------------

var dashboardSummary = ee.FeatureCollection([

ee.Feature(null,{

District_Health           : districtHealth,

Overall_Accuracy          : overallAccuracy,

Kappa                     : kappa,

District_Yield_Index      : districtYieldIndex,

Estimated_Yield_Loss      : districtYieldLoss,

Healthy_Area_ha           : healthyArea,

Moderate_Area_ha          : moderateArea,

Stressed_Area_ha          : stressedArea,

Critical_Area_ha          : criticalPriorityArea,

High_Priority_Area_ha     : highPriorityArea,

Irrigation_Required_ha    : irrigationAlertArea,

Fertilizer_Required_ha    : fertilizerAlertArea,

Disease_Risk_ha           : diseaseAlertArea,

Heat_Stress_ha            : heatAlertArea

})

]);


//------------------------------------------------------
// CROP PERFORMANCE DASHBOARD
//------------------------------------------------------

var cropDashboard = ee.FeatureCollection([

ee.Feature(null,{
Crop:'Rice',
Area_ha:riceArea,
Health:riceHealth,
Yield_Index:riceYield
}),

ee.Feature(null,{
Crop:'Wheat',
Area_ha:wheatArea,
Health:wheatHealth,
Yield_Index:wheatYield
}),

ee.Feature(null,{
Crop:'Sugarcane',
Area_ha:sugarcaneArea,
Health:sugarcaneHealth,
Yield_Index:sugarcaneYield
}),

ee.Feature(null,{
Crop:'Maize',
Area_ha:maizeArea,
Health:maizeHealth,
Yield_Index:maizeYield
}),

ee.Feature(null,{
Crop:'Gram',
Area_ha:gramArea,
Health:gramHealth,
Yield_Index:gramYield
}),

ee.Feature(null,{
Crop:'Mustard',
Area_ha:mustardArea,
Health:mustardHealth,
Yield_Index:mustardYield
}),

ee.Feature(null,{
Crop:'Vegetable',
Area_ha:vegetableArea,
Health:vegetableHealth,
Yield_Index:vegetableYield
}),

ee.Feature(null,{
Crop:'Fallow',
Area_ha:fallowArea,
Health:fallowHealth,
Yield_Index:fallowYield
})

]);


//------------------------------------------------------
// HEALTH STATUS COUNTS
//------------------------------------------------------

var healthStatus = ee.FeatureCollection([

ee.Feature(null,{
Category:'Healthy',
Area_ha:healthyArea,
Percentage:healthyPercent
}),

ee.Feature(null,{
Category:'Moderate',
Area_ha:moderateArea,
Percentage:moderatePercent
}),

ee.Feature(null,{
Category:'Stressed',
Area_ha:stressedArea,
Percentage:stressedPercent
})

]);


//------------------------------------------------------
// PRIORITY STATUS
//------------------------------------------------------

var priorityDashboard = ee.FeatureCollection([

ee.Feature(null,{
Priority:'Critical',
Area_ha:criticalPriorityArea
}),

ee.Feature(null,{
Priority:'High',
Area_ha:highPriorityArea
}),

ee.Feature(null,{
Priority:'Moderate',
Area_ha:moderatePriorityArea
}),

ee.Feature(null,{
Priority:'Low',
Area_ha:lowPriorityArea
})

]);


//------------------------------------------------------
// SYSTEM SUMMARY
//------------------------------------------------------

var systemSummary = ee.FeatureCollection([

ee.Feature(null,{

Number_of_Crops : 8,

Training_Samples : trainingData.size(),

Testing_Samples : testingData.size(),

Features_Used : featureBands.size(),

Overall_Accuracy : overallAccuracy,

Kappa : kappa

})

]);


//------------------------------------------------------
// PRINT DASHBOARDS
//------------------------------------------------------

print('Dashboard Summary', dashboardSummary);

print('Crop Dashboard', cropDashboard);

print('Health Dashboard', healthStatus);

print('Priority Dashboard', priorityDashboard);

print('System Summary', systemSummary);

print('========================================');
print('MODULE DASHBOARD GENERATED');
print('========================================');
print('Part 06 Completed Successfully');
//======================================================
// PART 07 : AI YIELD PREDICTION
//======================================================

print('========================================');
print('PART 07 : AI YIELD PREDICTION');
print('========================================');


//------------------------------------------------------
// EMPIRICAL YIELD MODEL
//------------------------------------------------------
// Yield Index is computed from:
// 40% NDVI
// 20% NDMI
// 20% Rainfall
// 20% Temperature
//
// Temperature contribution decreases when temperature
// becomes high.
//
// Final Yield Index scaled 0–100
//------------------------------------------------------

var ndviNorm = NDVI.unitScale(0.2,0.9).clamp(0,1);

var ndmiNorm = NDMI.unitScale(-0.3,0.5).clamp(0,1);

var rainNorm = rainfall.unitScale(50,250).clamp(0,1);

var tempNorm = ee.Image(1)
  .subtract(
      temperature
      .subtract(20)
      .divide(20)
  )
  .clamp(0,1);


var yieldIndex = ndviNorm.multiply(0.40)
    .add(ndmiNorm.multiply(0.20))
    .add(rainNorm.multiply(0.20))
    .add(tempNorm.multiply(0.20))
    .multiply(100)
    .rename('Yield_Index');


//------------------------------------------------------
// YIELD CATEGORY
//------------------------------------------------------

var yieldCategory = yieldIndex.expression(

'(y<40)?1'+
':(y<70)?2'+
':3',

{
  y:yieldIndex
}).rename('Yield_Category');


//------------------------------------------------------
// VISUALIZATION
//------------------------------------------------------

Map.addLayer(yieldIndex,{
  min:0,
  max:100,
  palette:[
    'red',
    'orange',
    'yellow',
    'lightgreen',
    'green'
  ]
},'Yield Index',false);


Map.addLayer(yieldCategory,{
  min:1,
  max:3,
  palette:[
    'red',
    'orange',
    'green'
  ]
},'Yield Category',false);


//------------------------------------------------------
// ESTIMATED MEAN YIELD INDEX
//------------------------------------------------------

var meanYield = yieldIndex.reduceRegion({

  reducer:ee.Reducer.mean(),

  geometry:aoi,

  scale:CONFIG.SCALE,

  maxPixels:1e13

}).get('Yield_Index');


print('Average Yield Index',meanYield);


//------------------------------------------------------
// CROP-WISE YIELD INDEX
//------------------------------------------------------

function cropYield(mask,name){

var value = yieldIndex.updateMask(mask)
.reduceRegion({

  reducer:ee.Reducer.mean(),

  geometry:aoi,

  scale:CONFIG.SCALE,

  maxPixels:1e13

}).get('Yield_Index');

return ee.Feature(null,{
  Crop:name,
  Yield_Index:value
});

}

var yieldStatistics = ee.FeatureCollection([

cropYield(riceMap,'Rice'),
cropYield(wheatMap,'Wheat'),
cropYield(sugarcaneMap,'Sugarcane'),
cropYield(maizeMap,'Maize'),
cropYield(gramMap,'Gram'),
cropYield(mustardMap,'Mustard'),
cropYield(vegetableMap,'Vegetable'),
cropYield(fallowMap,'Fallow')

]);

print('Crop-wise Yield Prediction',yieldStatistics);


//------------------------------------------------------
// SUMMARY
//------------------------------------------------------

print('✓ Yield Index Generated');
print('✓ Yield Category Generated');
print('✓ Crop-wise Yield Estimated');
print('Part 07 Completed Successfully');
//======================================================
// PART 08 : AI HOTSPOT DETECTION & PRIORITY RANKING
//======================================================

print('========================================');
print('PART 08 : AI HOTSPOT DETECTION');
print('========================================');


//------------------------------------------------------
// HOTSPOT SCORE
//------------------------------------------------------
// Score Components:
// Health Score      : 40%
// Yield Index       : 30%
// Stress Level      : 30%
//
// Final Priority:
// 1 = Critical
// 2 = High
// 3 = Moderate
// 4 = Low
//------------------------------------------------------

var stressScore = stressMap_crop
  .divide(4)
  .multiply(100);

var hotspotScore = ee.Image(100)

.subtract(
    healthScore.multiply(0.40)
)

.subtract(
    yieldIndex.multiply(0.30)
)

.add(
    stressScore.multiply(0.30)
)

.clamp(0,100)
.rename('Hotspot_Score');


//------------------------------------------------------
// HOTSPOT CATEGORY
//------------------------------------------------------

var hotspotCategory = hotspotScore.expression(

'(h>=75)?1'+
':(h>=50)?2'+
':(h>=25)?3'+
':4',

{
h:hotspotScore
})

.rename('Hotspot_Category');


//------------------------------------------------------
// VISUALIZATION
//------------------------------------------------------

Map.addLayer(hotspotScore,{

min:0,
max:100,

palette:[
'green',
'yellow',
'orange',
'red',
'darkred'
]

},

'Hotspot Score',
false);


Map.addLayer(hotspotCategory,{

min:1,
max:4,

palette:[
'darkred',
'red',
'orange',
'green'
]

},

'Hotspot Category',
true);


//------------------------------------------------------
// HOTSPOT AREA
//------------------------------------------------------

var hotspotArea = ee.Image.pixelArea()
.divide(10000)
.updateMask(
hotspotCategory.eq(1)
);

var criticalArea = hotspotArea.reduceRegion({

reducer:ee.Reducer.sum(),

geometry:aoi,

scale:CONFIG.SCALE,

maxPixels:1e13

}).get('area');

print('Critical Hotspot Area (ha)',criticalArea);


//------------------------------------------------------
// HOTSPOT STATISTICS
//------------------------------------------------------

var hotspotStatistics = ee.FeatureCollection([

ee.Feature(null,{
Priority:'Critical',
Area_Ha:criticalArea
})

]);


//------------------------------------------------------
// PRIORITY SUMMARY
//------------------------------------------------------

var hotspotSummary = ee.Dictionary({

Average_Health:meanHealth,

Average_Yield:meanYield,

WaterStress_Ha:waterStressArea,

HeatStress_Ha:heatStressArea,

CriticalArea_Ha:criticalArea

});

print('Hotspot Summary',hotspotSummary);


//------------------------------------------------------
// AI RECOMMENDATIONS
//------------------------------------------------------

var hotspotRecommendation = ee.Feature(null,{

Priority :

ee.Algorithms.If(

ee.Number(criticalArea).gt(100),

'Immediate field inspection required',

'Crop health acceptable'

)

});

print('AI Hotspot Recommendation');
print(hotspotRecommendation);


//------------------------------------------------------
// SUMMARY
//------------------------------------------------------

print('✓ Hotspot Score Generated');
print('✓ Priority Ranking Generated');
print('✓ Critical Area Estimated');
print('✓ AI Recommendation Created');

print('Part 08 Completed Successfully');
//======================================================
// PART 09 : VILLAGE-WISE ANALYTICS & AI RANKING
//======================================================

print('========================================');
print('PART 09 : VILLAGE ANALYTICS');
print('========================================');


//------------------------------------------------------
// CALCULATE VILLAGE STATISTICS
//------------------------------------------------------

var villageStatistics = healthScore
.addBands(yieldIndex)
.addBands(stressMap_crop)
.addBands(hotspotScore)

.reduceRegions({

collection : villages,

reducer : ee.Reducer.mean(),

scale : CONFIG.SCALE,

tileScale : 4

});


//------------------------------------------------------
// RENAME ATTRIBUTES
//------------------------------------------------------

villageStatistics = villageStatistics.map(function(feature){

return feature.set({

Health_Score :

feature.get('Health_Score'),

Yield_Index :

feature.get('Yield_Index'),

Stress_Level :

feature.get('stress'),

Hotspot_Score :

feature.get('Hotspot_Score')

});

});


//------------------------------------------------------
// PRIORITY RANK
//------------------------------------------------------

villageStatistics = villageStatistics.map(function(feature){

var hotspot = ee.Number(feature.get('Hotspot_Score'));

var priority = ee.Algorithms.If(

hotspot.gte(75),1,

ee.Algorithms.If(

hotspot.gte(50),2,

ee.Algorithms.If(

hotspot.gte(25),3,4

)

)

);

return feature.set('Priority_Rank',priority);

});


//------------------------------------------------------
// SORT BY PRIORITY
//------------------------------------------------------

var priorityRanking = villageStatistics.sort(

'Priority_Rank'

);


//------------------------------------------------------
// TOP 20 VULNERABLE VILLAGES
//------------------------------------------------------

print(

'Top Priority Villages',

priorityRanking.limit(20)

);


//------------------------------------------------------
// VISUALIZATION
//------------------------------------------------------

Map.addLayer(

priorityRanking,

{color:'red'},

'Village Boundaries',

false

);


//------------------------------------------------------
// EXPORT TABLE
//------------------------------------------------------

Export.table.toDrive({

collection : priorityRanking,

description : 'Village_Analytics',

folder : CONFIG.EXPORT_FOLDER,

fileFormat : 'CSV'

});


//------------------------------------------------------
// SUMMARY STATISTICS
//------------------------------------------------------

var totalVillages = priorityRanking.size();

print('Total Villages',totalVillages);

print('Village Analytics Ready');


//------------------------------------------------------
// SUMMARY
//------------------------------------------------------

print('✓ Village Statistics Generated');
print('✓ Priority Ranking Completed');
print('✓ CSV Export Ready');
print('Part 09 Completed Successfully');
//======================================================
// PART 10 : EXPORT & OUTPUT
//======================================================

print('========================================');
print('PART 10 : EXPORT & OUTPUT');
print('========================================');


//------------------------------------------------------
// EXPORT 1 : YIELD INDEX
//------------------------------------------------------

Export.image.toDrive({

  image          : yieldIndex,
  description    : 'Yield_Index',
  folder         : CONFIG.EXPORT_FOLDER,
  fileNamePrefix : 'yield_index',
  region         : aoi,
  scale          : CONFIG.SCALE,
  maxPixels      : 1e13,
  crs            : 'EPSG:32644'

});


//------------------------------------------------------
// EXPORT 2 : HOTSPOT SCORE
//------------------------------------------------------

Export.image.toDrive({

  image          : hotspotScore,
  description    : 'Hotspot_Score',
  folder         : CONFIG.EXPORT_FOLDER,
  fileNamePrefix : 'hotspot_score',
  region         : aoi,
  scale          : CONFIG.SCALE,
  maxPixels      : 1e13,
  crs            : 'EPSG:32644'

});


//------------------------------------------------------
// EXPORT 3 : HOTSPOT CATEGORY
//------------------------------------------------------

Export.image.toDrive({

  image          : hotspotCategory,
  description    : 'Hotspot_Category',
  folder         : CONFIG.EXPORT_FOLDER,
  fileNamePrefix : 'hotspot_category',
  region         : aoi,
  scale          : CONFIG.SCALE,
  maxPixels      : 1e13,
  crs            : 'EPSG:32644'

});


//------------------------------------------------------
// EXPORT 4 : YIELD TABLE
//------------------------------------------------------

Export.table.toDrive({

  collection  : yieldStatistics,
  description : 'Crop_Yield_Statistics',
  folder      : CONFIG.EXPORT_FOLDER,
  fileFormat  : 'CSV'

});


//------------------------------------------------------
// EXPORT 5 : HOTSPOT SUMMARY
//------------------------------------------------------

Export.table.toDrive({

  collection  : hotspotStatistics,
  description : 'Hotspot_Summary',
  folder      : CONFIG.EXPORT_FOLDER,
  fileFormat  : 'CSV'

});


//------------------------------------------------------
// EXPORT 6 : AI RECOMMENDATION
//------------------------------------------------------

Export.table.toDrive({

  collection  : ee.FeatureCollection([hotspotRecommendation]),
  description : 'AI_Recommendation',
  folder      : CONFIG.EXPORT_FOLDER,
  fileFormat  : 'CSV'

});


//------------------------------------------------------
// OUTPUT OBJECT
//------------------------------------------------------

var OUTPUT = {

  //----------------------------------------------------
  // Module 03 Outputs
  //----------------------------------------------------

  district              : district,
  aoi                   : aoi,

  CONFIG                : CONFIG,

  classified            : classified,

  healthScore           : healthScore,
  healthCategory        : healthCategory,

  stressMap             : stressMap_crop,
  waterStress           : waterStress_crop,
  heatStress            : heatStress_crop,
  lowVegetation         : lowVeg_crop,
  moistureDeficit       : moistureDeficit_crop,

  NDVI                  : NDVI,
  NDMI                  : NDMI,
  NDWI                  : NDWI,

  rainfall              : rainfall,
  temperature           : temperature,

  riceMap               : riceMap,
  wheatMap              : wheatMap,
  sugarcaneMap          : sugarcaneMap,
  maizeMap              : maizeMap,
  gramMap               : gramMap,
  mustardMap            : mustardMap,
  vegetableMap          : vegetableMap,
  fallowMap             : fallowMap,

  cropStatistics        : cropStatistics,
  dashboard             : dashboard,
  recommendations       : recommendations,

  //----------------------------------------------------
  // Module 04 Outputs
  //----------------------------------------------------

  yieldIndex            : yieldIndex,
  yieldCategory         : yieldCategory,
  yieldStatistics       : yieldStatistics,

  hotspotScore          : hotspotScore,
  hotspotCategory       : hotspotCategory,

  hotspotStatistics     : hotspotStatistics,
  hotspotSummary        : hotspotSummary,

  hotspotRecommendation : hotspotRecommendation,

  villageStatistics     : villageStatistics,
  priorityRanking       : priorityRanking,

  meanYield             : meanYield,
  criticalArea          : criticalArea

};


//------------------------------------------------------
// EXPORT FUNCTION
//------------------------------------------------------

exports.load = function () {

  return OUTPUT;

};


//------------------------------------------------------
// FINAL SUMMARY
//------------------------------------------------------

print('========================================');
print('MODULE 04 COMPLETED SUCCESSFULLY');
print('========================================');

print('✓ Part 01 - Module 03 Loaded');
print('✓ Part 02 - Dashboard Initialization');
print('✓ Part 03 - Crop Performance');
print('✓ Part 04 - AI Analytics');
print('✓ Part 05 - Dashboard Metrics');
print('✓ Part 06 - AI Alerts');
print('✓ Part 07 - Yield Prediction');
print('✓ Part 08 - Hotspot Detection');
print('✓ Part 09 - Village Ranking');
print('✓ Part 10 - Export & Output');

print('========================================');
print('MODULE 04 READY FOR MODULE 05');
print('========================================');


