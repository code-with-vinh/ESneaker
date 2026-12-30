import apiClient from "./apiClient";

const GHN_BASE = "/ghn";

/**
 * Get all provinces from GHN
 * @returns {Promise<Array>} Array of { ProvinceID, ProvinceName, ... }
 */
export async function getProvinces() {
  const { data } = await apiClient.get(`${GHN_BASE}/provinces`);
  return data;
}

/**
 * Get districts by province ID
 * @param {number|string} provinceId
 * @returns {Promise<Array>} Array of { DistrictID, DistrictName, ... }
 */
export async function getDistricts(provinceId) {
  const { data } = await apiClient.get(`${GHN_BASE}/districts`, {
    params: { province_id: Number(provinceId) },
  });
  return data;
}

/**
 * Get wards by district ID
 * @param {number|string} districtId
 * @returns {Promise<Array>} Array of { WardCode, WardName, ... }
 */
export async function getWards(districtId) {
  const { data } = await apiClient.post(`${GHN_BASE}/wards`, {
    district_id: Number(districtId),
  });
  return data;
}

/**
 * Calculate shipping fee
 * @param {Object} params - { toDistrictId, toWardCode, weight, insuranceValue }
 * @returns {Promise<{ shippingFee: number }>}
 */
export async function calculateShippingFee({ toDistrictId, toWardCode, weight = 500, insuranceValue = 0 }) {
  try {
    const { data } = await apiClient.post(`${GHN_BASE}/shipping-fee`, {
      toDistrictId,
      toWardCode,
      weight,
      insuranceValue,
    });
    return data || { shippingFee: 0 };
  } catch (err) {
    console.warn("GHN shipping fee unavailable, using fallback:", err?.response?.status || err.message);
    return { shippingFee: 0 };
  }
}
