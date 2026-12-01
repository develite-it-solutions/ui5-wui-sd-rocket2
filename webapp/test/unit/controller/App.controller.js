sap.ui.define(["wui/sd/rocket2/controller/App.controller"], (Controller) => {
    "use strict";
    QUnit.module("App");
    QUnit.test("Initializes view state and applies content density", (a) => {
        let style;
        Controller.prototype.onInit.call({
            getView:() => ({addStyleClass:(s) => {style=s;}}),
            getOwnerComponent:() => ({getContentDensityClass:() => "sapUiSizeCompact"})
        });
        a.strictEqual(style,"sapUiSizeCompact");
    });
});
