sap.ui.define([
    "wui/sd/rocket2/controller/SalesReps.controller", "wui/sd/rocket2/test/unit/helpers",
    "sap/m/MessageToast", "sap/ui/thirdparty/sinon", "sap/m/MessageBox"
], (Controller, H, MessageToast, sinon, MessageBox) => {
    "use strict";
    let f;
    QUnit.module("SalesReps: service behavior", {
        beforeEach() { f = H.fixture(Controller); f.c._sSelectedSalesRep = ""; sinon.stub(MessageToast, "show"); },
        afterEach() { MessageToast.show.restore(); f.destroy(); }
    });
    function headerRead() {
        f.c._onRouteMatched(H.route({}));
        return f.online.read.calls[0][1];
    }
    QUnit.test("Reads only HeaderSet in the deferred group", (a) => {
        f.c._onRouteMatched(H.route({}));
        a.deepEqual(f.online.read.calls.map((call) => call[0]), ["/HeaderSet"]);
        a.strictEqual(f.online.submitChanges.calls[0][0].groupId, "ReadData");
    });
    QUnit.test("Stores headers using the real SalesRep schema", (a) => {
        headerRead().success({results:[{SalesOrganization:"1000", SalesRep:"1", Currency:""}]});
        a.strictEqual(f.model.getProperty("/SalesRepSet/0/SalesRep"), "1");
        a.strictEqual(f.model.getProperty("/SalesRepSet/0/Currency"), "EUR");
        a.strictEqual(f.router.navTo.calls[0][1].salesRep, "1");
    });
    QUnit.test("Row press navigates with SalesRep", (a) => {
        f.model.setProperty("/SalesRepSet", [{SalesOrganization:"1000", SalesRep:"2"}]);
        f.c.onPressSalesRep({getSource:() => ({getBindingContext:() => ({getPath:() => "/SalesRepSet/0"})})});
        a.strictEqual(f.router.navTo.calls[0][1].salesRep, "2");
    });
    QUnit.test("Cached headers are not read twice", (a) => {
        f.model.setProperty("/SalesRepSet", []);
        f.c._onRouteMatched(H.route({salesRep:"2"}));
        a.strictEqual(f.online.read.calls.length, 0);
    });
    QUnit.test("Read failure clears busy and reports an error", (a) => {
        f.c._readFailed();
        a.strictEqual(f.app.getProperty("/busy"), false);
        a.strictEqual(MessageToast.show.firstCall.args[0], "salesRepsReadDataFailedMessage");
    });

    QUnit.module("SalesReps: unsaved changes before navigation", {
        beforeEach() {
            f = H.fixture(Controller);
            f.c._sSelectedSalesRep = "old";
            f.app.setProperty("/busy", false);
            f.app.setProperty("/hasChanges", true);
            f.model.setProperty("/CustomersSet", [{
                SalesOrganization: "1000", SalesRep: "old", CustomerNo: "1",
                SelectedOption: 2, SelectedOptionOriginal: 1, SelectedOptionIndex: 1
            }, {
                SalesOrganization: "1000", SalesRep: "old", CustomerNo: "2",
                SelectedOption: 2, SelectedOptionOriginal: 2, SelectedOptionIndex: 1
            }]);
            sinon.stub(MessageToast, "show");
            sinon.stub(MessageBox, "warning");
        },
        afterEach() {
            MessageBox.warning.restore();
            MessageToast.show.restore();
            f.destroy();
        }
    });

    function chooseAction(sAction) {
        f.c._navToCustomer("2000", "new");
        MessageBox.warning.firstCall.args[1].onClose(sAction);
    }

    function assertStayed(a) {
        a.strictEqual(f.router.navTo.calls.length, 0, "Does not navigate");
        a.strictEqual(f.c._sSelectedSalesRep, "old", "Keeps the previous sales rep");
        a.strictEqual(f.app.getProperty("/hasChanges"), true, "Keeps unsaved changes");
        a.strictEqual(f.model.getProperty("/CustomersSet/0/SelectedOption"), 2, "Keeps the edited option");
        a.strictEqual(f.model.getProperty("/CustomersSet/0/SelectedOptionOriginal"), 1, "Keeps the original option");
        a.strictEqual(f.app.getProperty("/busy"), false, "Releases the busy state");
    }

    QUnit.test("Offers all three actions before changing the sales rep", (a) => {
        f.c._navToCustomer("2000", "new");
        a.strictEqual(MessageBox.warning.firstCall.args[0], "salesRepsUnsavedChangesMessage");
        a.deepEqual(MessageBox.warning.firstCall.args[1].actions,
            ["salesRepsSaveAction", "salesRepsDiscardAction", "salesRepsCancelAction"]);
        assertStayed(a);
        a.strictEqual(f.online.update.calls.length, 0);
    });

    QUnit.test("Cancel keeps the current sales rep and all edits", (a) => {
        chooseAction("salesRepsCancelAction");
        assertStayed(a);
        a.strictEqual(f.online.submitChanges.calls.length, 0);
    });

    QUnit.test("Closing the dialog without an action keeps all edits", (a) => {
        chooseAction(null);
        assertStayed(a);
        a.strictEqual(f.online.submitChanges.calls.length, 0);
    });

    QUnit.test("Discard restores the original options and navigates without saving", (a) => {
        chooseAction("salesRepsDiscardAction");
        a.strictEqual(f.model.getProperty("/CustomersSet/0/SelectedOption"), 1);
        a.strictEqual(f.model.getProperty("/CustomersSet/0/SelectedOptionIndex"), 0);
        a.strictEqual(f.model.getProperty("/CustomersSet/1/SelectedOption"), 2);
        a.strictEqual(f.model.getProperty("/CustomersSet/1/SelectedOptionIndex"), 1);
        a.strictEqual(f.app.getProperty("/hasChanges"), false);
        a.strictEqual(f.online.update.calls.length, 0);
        a.strictEqual(f.online.submitChanges.calls.length, 0);
        a.strictEqual(f.router.navTo.calls.length, 1);
        a.strictEqual(f.router.navTo.calls[0][0], "customers");
        a.strictEqual(f.router.navTo.calls[0][1].salesOrganization, "2000");
        a.strictEqual(f.router.navTo.calls[0][1].salesRep, "new");
    });

    QUnit.test("Save writes only edited customers of the old sales rep and waits for success", (a) => {
        chooseAction("salesRepsSaveAction");
        a.strictEqual(f.router.navTo.calls.length, 0, "Waits for the backend");
        a.strictEqual(f.c._sSelectedSalesRep, "old");
        a.strictEqual(f.app.getProperty("/busy"), true);
        a.strictEqual(f.online.update.calls.length, 1);
        a.deepEqual(f.online.update.calls[0][1], {
            SalesOrganization: "1000", SalesRep: "old", CustomerNo: "1", SelectedOption: 2
        });
        a.strictEqual(f.online.update.calls[0][2].groupId, "WriteData");
        a.strictEqual(f.online.submitChanges.calls[0][0].groupId, "WriteData");
        f.online.submitChanges.calls[0][0].success({
            __batchResponses: [{__changeResponses: [{statusCode: "204"}]}]
        });
        a.strictEqual(f.model.getProperty("/CustomersSet/0/SelectedOptionOriginal"), 2);
        a.strictEqual(f.app.getProperty("/hasChanges"), false);
        a.strictEqual(f.router.navTo.calls.length, 1);
        a.strictEqual(f.router.navTo.calls[0][1].salesOrganization, "2000");
        a.strictEqual(f.router.navTo.calls[0][1].salesRep, "new");
        a.strictEqual(MessageBox.warning.callCount, 1, "Does not prompt again after saving");
    });

    QUnit.test("Transport errors keep the old sales rep and unsaved edits", (a) => {
        chooseAction("salesRepsSaveAction");
        f.online.submitChanges.calls[0][0].error();
        assertStayed(a);
        a.strictEqual(MessageToast.show.firstCall.args[0], "customersSaveFailedMessage");
    });

    [
        {response: {statusCode: "400"}},
        {__changeResponses: [{statusCode: "204"}, {statusCode: "500"}]}
    ].forEach((oResponse, iIndex) => {
        QUnit.test("Batch error variant " + iIndex + " prevents navigation", (a) => {
            chooseAction("salesRepsSaveAction");
            f.online.submitChanges.calls[0][0].success({__batchResponses: [oResponse]});
            assertStayed(a);
            a.strictEqual(MessageToast.show.firstCall.args[0], "customersSaveFailedMessage");
        });
    });

    QUnit.test("Navigates immediately without unsaved changes", (a) => {
        f.app.setProperty("/hasChanges", false);
        f.c._navToCustomer("2000", "new");
        a.strictEqual(MessageBox.warning.callCount, 0);
        a.strictEqual(f.online.submitChanges.calls.length, 0);
        a.strictEqual(f.router.navTo.calls.length, 1);
        a.strictEqual(f.router.navTo.calls[0][1].salesRep, "new");
    });

    QUnit.test("Selecting the current sales rep does not prompt or navigate", (a) => {
        f.c._navToCustomer("1000", "old");
        a.strictEqual(MessageBox.warning.callCount, 0);
        a.strictEqual(f.online.submitChanges.calls.length, 0);
        assertStayed(a);
    });

});
