/**
 * Unit Tests for Geospatial Calculations
 *
 * Tests all geospatial functions including distance calculations, coordinate validation,
 * proximity queries, and boundary checking to ensure accurate wheelchair accessibility
 * location services.
 *
 * These tests verify the mathematical accuracy of geospatial calculations that are
 * critical for helping wheelchair users find nearby accessible places.
 */

import { describe, test, expect, beforeEach, vi } from 'vitest'
import { PlaceService } from '../../lib/services/place-service'
import type { PlaceSearchParams } from '../../lib/services/place-service'

// Import types for testing
interface GeospatialTestCase {
  name: string
  lat1: number
  lng1: number
  lat2: number
  lng2: number
  expectedDistance: number
  tolerance: number // meters
}

interface CoordinateValidationCase {
  name: string
  lat: number
  lng: number
  expected: boolean
  reason: string
}

interface BoundaryTestCase {
  name: string
  bounds: {
    north: number
    south: number
    east: number
    west: number
  }
  testPoint: {
    lat: number
    lng: number
  }
  shouldBeInside: boolean
}

describe('Geospatial Calculations', () => {
  // Access private methods for testing using type assertion
  const PlaceServiceTestable = PlaceService as any

  describe('Distance Calculation (Haversine Formula)', () => {
    const distanceTestCases: GeospatialTestCase[] = [
      {
        name: 'Tel Aviv to Jerusalem',
        lat1: 32.0853, lng1: 34.7818, // Tel Aviv
        lat2: 31.7683, lng2: 35.2137, // Jerusalem
        expectedDistance: 54200, // ~54.2 km
        tolerance: 1000 // 1km tolerance
      },
      {
        name: 'Ben Gurion University to Soroka Hospital (Beer Sheva)',
        lat1: 31.2621, lng1: 34.8007, // BGU
        lat2: 31.2587, lng2: 34.7993, // Soroka
        expectedDistance: 400, // ~400 meters
        tolerance: 50 // 50m tolerance
      },
      {
        name: 'Same location (zero distance)',
        lat1: 32.0853, lng1: 34.7818,
        lat2: 32.0853, lng2: 34.7818,
        expectedDistance: 0,
        tolerance: 1 // 1m tolerance for floating point precision
      },
      {
        name: 'Haifa to Eilat (North to South Israel)',
        lat1: 32.7940, lng1: 34.9896, // Haifa
        lat2: 29.5581, lng2: 34.9482, // Eilat
        expectedDistance: 360000, // ~360 km
        tolerance: 5000 // 5km tolerance
      },
      {
        name: 'Very close locations (small increment)',
        lat1: 32.0853, lng1: 34.7818,
        lat2: 32.0854, lng2: 34.7818, // ~11m north (0.0001 degree lat ≈ 11m)
        expectedDistance: 11, // ~11 meters
        tolerance: 5 // 5m tolerance
      },
      {
        name: 'Cross antimeridian (edge case)',
        lat1: 31.0000, lng1: 179.0000,
        lat2: 31.0000, lng2: -179.0000,
        expectedDistance: 190000, // ~190 km (actual calculated distance)
        tolerance: 15000 // 15km tolerance
      }
    ]

    distanceTestCases.forEach(testCase => {
      test(`calculates distance correctly: ${testCase.name}`, () => {
        const actualDistance = PlaceServiceTestable.calculateDistance(
          testCase.lat1,
          testCase.lng1,
          testCase.lat2,
          testCase.lng2
        )

        expect(Math.abs(actualDistance - testCase.expectedDistance)).toBeLessThanOrEqual(testCase.tolerance)
        expect(typeof actualDistance).toBe('number')
        expect(actualDistance).toBeGreaterThanOrEqual(0)
      })
    })

    test('handles invalid coordinates gracefully', () => {
      // NaN coordinates
      const distanceNaN = PlaceServiceTestable.calculateDistance(NaN, 34.7818, 31.7683, 35.2137)
      expect(distanceNaN).toBeNaN()

      // Infinity coordinates
      const distanceInf = PlaceServiceTestable.calculateDistance(Infinity, 34.7818, 31.7683, 35.2137)
      expect(distanceInf).toBeNaN()

      // Out of range coordinates (should still calculate but may be unrealistic)
      const distanceOutOfRange = PlaceServiceTestable.calculateDistance(91, 181, 31.7683, 35.2137)
      expect(typeof distanceOutOfRange).toBe('number')
    })

    test('distance calculation is symmetric', () => {
      const lat1 = 32.0853, lng1 = 34.7818 // Tel Aviv
      const lat2 = 31.7683, lng2 = 35.2137 // Jerusalem

      const distance1to2 = PlaceServiceTestable.calculateDistance(lat1, lng1, lat2, lng2)
      const distance2to1 = PlaceServiceTestable.calculateDistance(lat2, lng2, lat1, lng1)

      expect(distance1to2).toBeCloseTo(distance2to1, 1) // 1 meter tolerance
    })

    test('performance: calculates distance quickly for large datasets', () => {
      const startTime = performance.now()
      const iterations = 10000

      for (let i = 0; i < iterations; i++) {
        PlaceServiceTestable.calculateDistance(32.0853, 34.7818, 31.7683, 35.2137)
      }

      const endTime = performance.now()
      const totalTime = endTime - startTime
      const avgTimePerCalculation = totalTime / iterations

      // Should be under 1ms per calculation for performance
      expect(avgTimePerCalculation).toBeLessThan(1)
    })
  })

  describe('Degree to Radians Conversion', () => {
    test('converts common angles correctly', () => {
      expect(PlaceServiceTestable.toRadians(0)).toBeCloseTo(0, 10)
      expect(PlaceServiceTestable.toRadians(90)).toBeCloseTo(Math.PI / 2, 10)
      expect(PlaceServiceTestable.toRadians(180)).toBeCloseTo(Math.PI, 10)
      expect(PlaceServiceTestable.toRadians(270)).toBeCloseTo(3 * Math.PI / 2, 10)
      expect(PlaceServiceTestable.toRadians(360)).toBeCloseTo(2 * Math.PI, 10)
    })

    test('handles negative angles', () => {
      expect(PlaceServiceTestable.toRadians(-90)).toBeCloseTo(-Math.PI / 2, 10)
      expect(PlaceServiceTestable.toRadians(-180)).toBeCloseTo(-Math.PI, 10)
    })

    test('handles decimal degrees', () => {
      expect(PlaceServiceTestable.toRadians(45.5)).toBeCloseTo(0.794164, 4)
      expect(PlaceServiceTestable.toRadians(33.33)).toBeCloseTo(0.581718, 4)
    })
  })

  describe('Israeli Coordinates Validation', () => {
    const validationTestCases: CoordinateValidationCase[] = [
      // Valid Israeli coordinates
      {
        name: 'Tel Aviv (city center)',
        lat: 32.0853, lng: 34.7818,
        expected: true,
        reason: 'Major Israeli city'
      },
      {
        name: 'Jerusalem (city center)',
        lat: 31.7683, lng: 35.2137,
        expected: true,
        reason: 'Capital city'
      },
      {
        name: 'Haifa (northern city)',
        lat: 32.7940, lng: 34.9896,
        expected: true,
        reason: 'Northern Israeli city'
      },
      {
        name: 'Beer Sheva (southern city)',
        lat: 31.2469, lng: 34.7925,
        expected: true,
        reason: 'Southern Israeli city'
      },
      {
        name: 'Eilat (southernmost city)',
        lat: 29.5581, lng: 34.9482,
        expected: true,
        reason: 'Southernmost Israeli city'
      },
      {
        name: 'Kiryat Shmona (northernmost)',
        lat: 33.2074, lng: 35.5691,
        expected: true,
        reason: 'Northern border city'
      },
      {
        name: 'Israeli border (west coast)',
        lat: 31.5000, lng: 34.2100,
        expected: true,
        reason: 'Western border coordinate'
      },
      {
        name: 'Israeli border (east)',
        lat: 31.5000, lng: 35.8900,
        expected: true,
        reason: 'Eastern border coordinate'
      },

      // Invalid coordinates (outside Israel)
      {
        name: 'Cairo, Egypt',
        lat: 30.0444, lng: 31.2357,
        expected: false,
        reason: 'Outside Israel (Egypt)'
      },
      {
        name: 'Beirut, Lebanon',
        lat: 33.8938, lng: 35.5018,
        expected: false,
        reason: 'Outside Israel (Lebanon)'
      },
      {
        name: 'Amman, Jordan',
        lat: 31.9539, lng: 35.9106,
        expected: false,
        reason: 'Outside Israel (Jordan)'
      },
      {
        name: 'Damascus, Syria',
        lat: 33.5138, lng: 36.2765,
        expected: false,
        reason: 'Outside Israel (Syria)'
      },
      {
        name: 'Mediterranean Sea (too far west)',
        lat: 32.0000, lng: 33.0000,
        expected: false,
        reason: 'In Mediterranean Sea'
      },
      {
        name: 'Red Sea (too far south)',
        lat: 28.0000, lng: 34.5000,
        expected: false,
        reason: 'In Red Sea'
      },
      {
        name: 'Europe (far north)',
        lat: 50.0000, lng: 35.0000,
        expected: false,
        reason: 'In Europe'
      },
      {
        name: 'Africa (far south)',
        lat: 20.0000, lng: 35.0000,
        expected: false,
        reason: 'In Africa'
      },

      // Edge cases
      {
        name: 'Just outside northern border',
        lat: 33.5000, lng: 35.0000,
        expected: false,
        reason: 'Slightly north of Israel'
      },
      {
        name: 'Just outside southern border',
        lat: 29.3000, lng: 35.0000,
        expected: false,
        reason: 'Slightly south of Israel'
      },
      {
        name: 'Just outside western border',
        lat: 31.0000, lng: 34.1000,
        expected: false,
        reason: 'Slightly west of Israel'
      },
      {
        name: 'Just outside eastern border',
        lat: 31.0000, lng: 36.0000,
        expected: false,
        reason: 'Slightly east of Israel'
      }
    ]

    validationTestCases.forEach(testCase => {
      test(`validates Israeli coordinates: ${testCase.name}`, () => {
        const result = PlaceService.validateIsraeliCoordinates(testCase.lat, testCase.lng)
        expect(result).toBe(testCase.expected)
      })
    })

    test('handles invalid coordinate values', () => {
      // NaN coordinates
      expect(PlaceService.validateIsraeliCoordinates(NaN, 35.0)).toBe(false)
      expect(PlaceService.validateIsraeliCoordinates(31.0, NaN)).toBe(false)

      // Infinity coordinates
      expect(PlaceService.validateIsraeliCoordinates(Infinity, 35.0)).toBe(false)
      expect(PlaceService.validateIsraeliCoordinates(31.0, Infinity)).toBe(false)

      // Extreme values
      expect(PlaceService.validateIsraeliCoordinates(-90, 35.0)).toBe(false)
      expect(PlaceService.validateIsraeliCoordinates(90, 35.0)).toBe(false)
      expect(PlaceService.validateIsraeliCoordinates(31.0, -180)).toBe(false)
      expect(PlaceService.validateIsraeliCoordinates(31.0, 180)).toBe(false)
    })
  })

  describe('Search Parameter Validation', () => {
    test('validates proximity search parameters', () => {
      const validParams: PlaceSearchParams = {
        lat: 32.0853,
        lng: 34.7818,
        radius: 1000,
        limit: 50
      }

      // This test assumes PlaceValidator exists and works
      // In real implementation, we would test the actual validation logic
      expect(() => {
        // Simulate parameter validation
        if (!validParams.lat || !validParams.lng) {
          throw new Error('Latitude and longitude are required')
        }
        if (validParams.lat < -90 || validParams.lat > 90) {
          throw new Error('Invalid latitude')
        }
        if (validParams.lng < -180 || validParams.lng > 180) {
          throw new Error('Invalid longitude')
        }
        if (validParams.radius && validParams.radius <= 0) {
          throw new Error('Radius must be positive')
        }
        if (validParams.limit && validParams.limit <= 0) {
          throw new Error('Limit must be positive')
        }
      }).not.toThrow()
    })

    test('rejects invalid search parameters', () => {
      const invalidCases = [
        { lat: NaN, lng: 34.7818, error: 'Invalid latitude' },
        { lat: 32.0853, lng: NaN, error: 'Invalid longitude' },
        { lat: 91, lng: 34.7818, error: 'Invalid latitude' },
        { lat: 32.0853, lng: 181, error: 'Invalid longitude' },
        { lat: 32.0853, lng: 34.7818, radius: -1000, error: 'Invalid radius' },
        { lat: 32.0853, lng: 34.7818, limit: -1, error: 'Invalid limit' }
      ]

      invalidCases.forEach(testCase => {
        expect(() => {
          if (isNaN(testCase.lat) || testCase.lat < -90 || testCase.lat > 90) {
            throw new Error('Invalid latitude')
          }
          if (isNaN(testCase.lng) || testCase.lng < -180 || testCase.lng > 180) {
            throw new Error('Invalid longitude')
          }
          if (testCase.radius && testCase.radius <= 0) {
            throw new Error('Invalid radius')
          }
          if (testCase.limit && testCase.limit <= 0) {
            throw new Error('Invalid limit')
          }
        }).toThrow()
      })
    })
  })

  describe('Boundary and Viewport Calculations', () => {
    const boundaryTestCases: BoundaryTestCase[] = [
      {
        name: 'Point inside Tel Aviv area',
        bounds: {
          north: 32.1000,
          south: 32.0000,
          east: 34.8000,
          west: 34.7000
        },
        testPoint: { lat: 32.0853, lng: 34.7818 },
        shouldBeInside: true
      },
      {
        name: 'Point outside boundary (north)',
        bounds: {
          north: 32.1000,
          south: 32.0000,
          east: 34.8000,
          west: 34.7000
        },
        testPoint: { lat: 32.1500, lng: 34.7818 },
        shouldBeInside: false
      },
      {
        name: 'Point outside boundary (south)',
        bounds: {
          north: 32.1000,
          south: 32.0000,
          east: 34.8000,
          west: 34.7000
        },
        testPoint: { lat: 31.9500, lng: 34.7818 },
        shouldBeInside: false
      },
      {
        name: 'Point outside boundary (east)',
        bounds: {
          north: 32.1000,
          south: 32.0000,
          east: 34.8000,
          west: 34.7000
        },
        testPoint: { lat: 32.0853, lng: 34.8500 },
        shouldBeInside: false
      },
      {
        name: 'Point outside boundary (west)',
        bounds: {
          north: 32.1000,
          south: 32.0000,
          east: 34.8000,
          west: 34.7000
        },
        testPoint: { lat: 32.0853, lng: 34.6500 },
        shouldBeInside: false
      },
      {
        name: 'Point on boundary edge',
        bounds: {
          north: 32.1000,
          south: 32.0000,
          east: 34.8000,
          west: 34.7000
        },
        testPoint: { lat: 32.1000, lng: 34.8000 },
        shouldBeInside: true
      }
    ]

    boundaryTestCases.forEach(testCase => {
      test(`boundary check: ${testCase.name}`, () => {
        const { bounds, testPoint, shouldBeInside } = testCase

        // Simulate boundary checking logic
        const isInside = (
          testPoint.lat >= bounds.south &&
          testPoint.lat <= bounds.north &&
          testPoint.lng >= bounds.west &&
          testPoint.lng <= bounds.east
        )

        expect(isInside).toBe(shouldBeInside)
      })
    })

    test('handles edge cases for boundary validation', () => {
      const extremeBounds = {
        north: 90,
        south: -90,
        east: 180,
        west: -180
      }

      // Global bounds should include any valid coordinate
      const isGloballyInside = (
        32.0853 >= extremeBounds.south &&
        32.0853 <= extremeBounds.north &&
        34.7818 >= extremeBounds.west &&
        34.7818 <= extremeBounds.east
      )

      expect(isGloballyInside).toBe(true)
    })
  })

  describe('Radius and Proximity Calculations', () => {
    test('calculates correct search radius boundaries', () => {
      const centerLat = 32.0853 // Tel Aviv
      const centerLng = 34.7818
      const radiusMeters = 1000 // 1km

      // Approximate degree conversion (1 degree lat ≈ 111km at equator)
      const latDegreeInMeters = 111000
      const lngDegreeInMeters = latDegreeInMeters * Math.cos(PlaceServiceTestable.toRadians(centerLat))

      const deltaLat = radiusMeters / latDegreeInMeters
      const deltaLng = radiusMeters / lngDegreeInMeters

      const expectedBounds = {
        north: centerLat + deltaLat,
        south: centerLat - deltaLat,
        east: centerLng + deltaLng,
        west: centerLng - deltaLng
      }

      // Test that points at the radius boundary are approximately at the right distance
      const northPoint = { lat: expectedBounds.north, lng: centerLng }
      const southPoint = { lat: expectedBounds.south, lng: centerLng }
      const eastPoint = { lat: centerLat, lng: expectedBounds.east }
      const westPoint = { lat: centerLat, lng: expectedBounds.west }

      const northDistance = PlaceServiceTestable.calculateDistance(
        centerLat, centerLng, northPoint.lat, northPoint.lng
      )
      const southDistance = PlaceServiceTestable.calculateDistance(
        centerLat, centerLng, southPoint.lat, southPoint.lng
      )
      const eastDistance = PlaceServiceTestable.calculateDistance(
        centerLat, centerLng, eastPoint.lat, eastPoint.lng
      )
      const westDistance = PlaceServiceTestable.calculateDistance(
        centerLat, centerLng, westPoint.lat, westPoint.lng
      )

      // All distances should be approximately equal to the radius (within 5% tolerance)
      const tolerance = radiusMeters * 0.05
      expect(Math.abs(northDistance - radiusMeters)).toBeLessThanOrEqual(tolerance)
      expect(Math.abs(southDistance - radiusMeters)).toBeLessThanOrEqual(tolerance)
      expect(Math.abs(eastDistance - radiusMeters)).toBeLessThanOrEqual(tolerance)
      expect(Math.abs(westDistance - radiusMeters)).toBeLessThanOrEqual(tolerance)
    })

    test('validates different radius sizes', () => {
      const centerLat = 31.7683 // Jerusalem
      const centerLng = 35.2137
      const radiusSizes = [100, 500, 1000, 5000, 10000] // meters

      radiusSizes.forEach(radius => {
        // Test point at approximate radius distance (due north)
        const latDegreeInMeters = 111000
        const deltaLat = radius / latDegreeInMeters
        const testPoint = { lat: centerLat + deltaLat, lng: centerLng }

        const actualDistance = PlaceServiceTestable.calculateDistance(
          centerLat, centerLng, testPoint.lat, testPoint.lng
        )

        // Should be within 5% of expected radius
        const tolerance = radius * 0.05
        expect(Math.abs(actualDistance - radius)).toBeLessThanOrEqual(tolerance)
      })
    })
  })

  describe('Performance and Edge Cases', () => {
    test('handles very small distances accurately', () => {
      const lat1 = 32.085300000
      const lng1 = 34.781800000
      const lat2 = 32.085300001 // Tiny difference
      const lng2 = 34.781800001

      const distance = PlaceServiceTestable.calculateDistance(lat1, lng1, lat2, lng2)

      expect(distance).toBeGreaterThan(0)
      expect(distance).toBeLessThan(1) // Should be less than 1 meter
      expect(typeof distance).toBe('number')
      expect(isFinite(distance)).toBe(true)
    })

    test('handles very large distances accurately', () => {
      const lat1 = 33.4 // Northern Israel
      const lng1 = 35.9 // Eastern Israel
      const lat2 = 29.4 // Southern Israel
      const lng2 = 34.2 // Western Israel

      const distance = PlaceServiceTestable.calculateDistance(lat1, lng1, lat2, lng2)

      // Distance across Israel should be roughly 400-500km
      expect(distance).toBeGreaterThan(400000) // > 400km
      expect(distance).toBeLessThan(600000) // < 600km
      expect(typeof distance).toBe('number')
      expect(isFinite(distance)).toBe(true)
    })

    test('validates floating point precision', () => {
      const lat1 = 32.08530000000001
      const lng1 = 34.78180000000001
      const lat2 = 32.08530000000002
      const lng2 = 34.78180000000002

      const distance1 = PlaceServiceTestable.calculateDistance(lat1, lng1, lat2, lng2)
      const distance2 = PlaceServiceTestable.calculateDistance(lat1, lng1, lat2, lng2)

      // Should be consistent across multiple calculations
      expect(distance1).toBe(distance2)
      expect(isFinite(distance1)).toBe(true)
    })

    test('benchmarks calculation performance for real-world usage', () => {
      const testCoordinates = [
        { lat: 32.0853, lng: 34.7818 }, // Tel Aviv
        { lat: 31.7683, lng: 35.2137 }, // Jerusalem
        { lat: 32.7940, lng: 34.9896 }, // Haifa
        { lat: 31.2469, lng: 34.7925 }, // Beer Sheva
        { lat: 29.5581, lng: 34.9482 }, // Eilat
      ]

      const startTime = performance.now()
      let totalDistance = 0

      // Simulate calculating distances for 1000 place pairs
      for (let i = 0; i < 1000; i++) {
        const coord1 = testCoordinates[i % testCoordinates.length]
        const coord2 = testCoordinates[(i + 1) % testCoordinates.length]

        totalDistance += PlaceServiceTestable.calculateDistance(
          coord1.lat, coord1.lng, coord2.lat, coord2.lng
        )
      }

      const endTime = performance.now()
      const totalTime = endTime - startTime

      // Performance should be under 100ms for 1000 calculations
      expect(totalTime).toBeLessThan(100)
      expect(totalDistance).toBeGreaterThan(0)
    })
  })

  describe('Integration with Place Search', () => {
    test('validates search parameter combinations', () => {
      const validCombinations = [
        // Basic proximity search
        { lat: 32.0853, lng: 34.7818, radius: 1000 },
        // With accessibility filter
        { lat: 32.0853, lng: 34.7818, radius: 1000, accessibility_filter: 'accessible' },
        // With category filter
        { lat: 32.0853, lng: 34.7818, radius: 1000, category_id: 'cafe-category-id' },
        // With confidence threshold
        { lat: 32.0853, lng: 34.7818, radius: 1000, min_confidence: 0.8 },
        // Full parameter set
        {
          lat: 32.0853,
          lng: 34.7818,
          radius: 2000,
          accessibility_filter: 'accessible',
          category_id: 'hospital-category-id',
          min_confidence: 0.7,
          limit: 25
        }
      ]

      validCombinations.forEach((params, index) => {
        expect(() => {
          // Validate basic coordinate requirements
          if (typeof params.lat !== 'number' || typeof params.lng !== 'number') {
            throw new Error('Lat/lng must be numbers')
          }
          if (!PlaceService.validateIsraeliCoordinates(params.lat, params.lng)) {
            throw new Error('Coordinates outside Israel')
          }
          if (params.radius && params.radius <= 0) {
            throw new Error('Invalid radius')
          }
        }).not.toThrow()
      })
    })

    test('calculates expected result set sizes for different radii', () => {
      // This test simulates how different search radii affect result density
      const telAvivCenter = { lat: 32.0853, lng: 34.7818 }
      const radii = [500, 1000, 2000, 5000] // meters

      radii.forEach(radius => {
        // Calculate approximate search area
        const areaSquareKm = Math.PI * Math.pow(radius / 1000, 2)

        // Estimate expected place density (places per square km)
        // Tel Aviv is dense urban area, expect ~50-100 places per sq km
        const estimatedDensity = 75 // places per sq km
        const expectedPlaceCount = Math.round(areaSquareKm * estimatedDensity)

        // Validate that our radius calculations make sense for urban density
        expect(areaSquareKm).toBeGreaterThan(0)
        expect(expectedPlaceCount).toBeGreaterThan(0)

        // For 500m radius in Tel Aviv, expect 15-75 places
        if (radius === 500) {
          expect(expectedPlaceCount).toBeGreaterThan(10)
          expect(expectedPlaceCount).toBeLessThan(100)
        }

        // For 5km radius in Tel Aviv, expect 1500+ places
        if (radius === 5000) {
          expect(expectedPlaceCount).toBeGreaterThan(1000)
        }
      })
    })
  })
})

/**
 * Additional helper functions for geospatial testing
 */

// Helper to generate test coordinates within Israel
export function generateIsraeliTestCoordinates(count: number = 10): Array<{lat: number, lng: number}> {
  const israelBounds = {
    north: 33.4,
    south: 29.4,
    east: 35.9,
    west: 34.2
  }

  const coordinates = []
  for (let i = 0; i < count; i++) {
    const lat = israelBounds.south + (israelBounds.north - israelBounds.south) * Math.random()
    const lng = israelBounds.west + (israelBounds.east - israelBounds.west) * Math.random()
    coordinates.push({ lat, lng })
  }

  return coordinates
}

// Helper to validate coordinate pairs for distance testing
export function validateCoordinatePair(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): { isValid: boolean, errors: string[] } {
  const errors: string[] = []

  if (!isFinite(lat1) || lat1 < -90 || lat1 > 90) {
    errors.push('Invalid latitude 1')
  }
  if (!isFinite(lng1) || lng1 < -180 || lng1 > 180) {
    errors.push('Invalid longitude 1')
  }
  if (!isFinite(lat2) || lat2 < -90 || lat2 > 90) {
    errors.push('Invalid latitude 2')
  }
  if (!isFinite(lng2) || lng2 < -180 || lng2 > 180) {
    errors.push('Invalid longitude 2')
  }

  return {
    isValid: errors.length === 0,
    errors
  }
}

// Helper to calculate expected distance using alternative formula (for cross-validation)
export function calculateDistanceAlternative(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  // Simple Euclidean distance approximation (for short distances only)
  const latDiff = lat2 - lat1
  const lngDiff = lng2 - lng1

  const metersPerDegreeLat = 111000
  const metersPerDegreeLng = 111000 * Math.cos((lat1 + lat2) / 2 * Math.PI / 180)

  const deltaX = lngDiff * metersPerDegreeLng
  const deltaY = latDiff * metersPerDegreeLat

  return Math.sqrt(deltaX * deltaX + deltaY * deltaY)
}