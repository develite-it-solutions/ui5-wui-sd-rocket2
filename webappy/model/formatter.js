sap.ui.define([
	"sap/ui/core/format/NumberFormat"
], (NumberFormat) => {
	"use strict";

	/**
	 * The formatter class which contains the formatting logic for the application
	 *
	 * @class
	 * @name wui.sd.rocket2.model.formatter
	 */
	return {

		/**
		 * Rounds the number unit value to 2 digits
		 * @public
		 * @param {string} sValue the number string to be rounded
		 * @returns {string} sValue with 2 digits rounded
		 * @memberof wui.sd.rocket2.model.formatter
		 */
		numberUnit(sValue) {
			if (!sValue) {
				return "";
			}
			return parseFloat(sValue).toFixed(2);
		},

		/**
		 * Removes the leading zeroes from a String (e.g. Vknum)
		 * @param {String} sString the string with leading zeroes
		 * @returns {String} sString without lading zeroes
		 */
		removeLeadingZeroes: function(sString){
			try {
				var iIntFromString = parseInt(sString, 10);
				return iIntFromString + "";
			} catch (oException){
				return sString;
			}
		},

		/**
		* Calculates and formats the percentage change between two values.
		* Returns a dash if the calculation is not possible.
		*
		* @param {number|string} vCurrent Current year value
		* @param {number|string} vPrevious Previous year value
		* @returns {string} Formatted percentage change
		*/
		percentageChange: function (vCurrent, vPrevious) {
			const fCurrent = Number(vCurrent);
			const fPrevious = Number(vPrevious);

			if (vCurrent == null || vPrevious == null ||
				!Number.isFinite(fCurrent) ||
				!Number.isFinite(fPrevious) ||
				fPrevious === 0) {
				return "–";
			}

			const fChange = (fCurrent - fPrevious) / fPrevious * 100;

			return NumberFormat.getFloatInstance({
				minFractionDigits: 1,
				maxFractionDigits: 1
			}).format(fChange) + " %";
		},

		/**
		* Calculates and formats the absolute difference between two values.
		* Returns a dash if the calculation is not possible.
		*
		* @param {number|string} vCurrent Current year value
		* @param {number|string} vPrevious Previous year value
		* @returns {string} Formatted absolute difference
		*/
		absoluteChange: function (vCurrent, vPrevious) {
			const fCurrent = Number(vCurrent);
			const fPrevious = Number(vPrevious);

			if (vCurrent == null || vPrevious == null ||
				!Number.isFinite(fCurrent) ||
				!Number.isFinite(fPrevious)) {
				return "–";
			}

			return NumberFormat.getFloatInstance({
				minFractionDigits: 1,
				maxFractionDigits: 1
			}).format(fCurrent - fPrevious) + " PP";
		},

		/**
		* Determines the semantic state based on the change between two values.
		*
		* @param {number|string} vCurrent Current year value
		* @param {number|string} vPrevious Previous year value
		* @returns {sap.ui.core.ValueState} Semantic state (Success, Error or None)
		*/
		changeState: function (vCurrent, vPrevious) {
			const fCurrent = Number(vCurrent);
			const fPrevious = Number(vPrevious);

			if (vCurrent == null || vPrevious == null ||
				!Number.isFinite(fCurrent) ||
				!Number.isFinite(fPrevious)) {
				return "None";
			}

			if (fCurrent > fPrevious) {
				return "Success";
			}

			if (fCurrent < fPrevious) {
				return "Error";
			}

			return "None";
		},

		/**
		* Returns a trend icon based on the change between two values.
		*
		* @param {number|string} vCurrent Current year value
		* @param {number|string} vPrevious Previous year value
		* @returns {string} SAP icon URI
		*/
		changeIcon: function (vCurrent, vPrevious) {
			const fCurrent = Number(vCurrent);
			const fPrevious = Number(vPrevious);

			if (vCurrent == null || vPrevious == null ||
				!Number.isFinite(fCurrent) ||
				!Number.isFinite(fPrevious)) {
				return "";
			}

			if (fCurrent > fPrevious) {
				return "sap-icon://trend-up";
			}

			if (fCurrent < fPrevious) {
				return "sap-icon://trend-down";
			}

			return "";
		}
	};

});
