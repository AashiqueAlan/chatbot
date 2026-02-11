/* global QUnit */
QUnit.config.autostart = false;

sap.ui.require(["carrieranalytic/test/integration/AllJourneys"
], function () {
	QUnit.start();
});
