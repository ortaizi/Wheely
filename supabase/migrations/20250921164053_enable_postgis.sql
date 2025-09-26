-- Enable PostGIS extension for geospatial functionality
CREATE EXTENSION IF NOT EXISTS postgis;

-- Enable PostGIS raster extension for raster support (optional)
-- CREATE EXTENSION IF NOT EXISTS postgis_raster;

-- Enable PostGIS topology extension (optional)
-- CREATE EXTENSION IF NOT EXISTS postgis_topology;

-- Verify PostGIS is working
SELECT PostGIS_Version();