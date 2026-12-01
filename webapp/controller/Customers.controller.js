sap.ui.define([
    "wui/sd/rocket2/controller/BaseController",
    "wui/sd/rocket2/model/formatter",
    "sap/m/MessageToast",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator"
], function (BaseController, formatter, MessageToast, Filter, FilterOperator) {
    "use strict";

    return BaseController.extend("wui.sd.rocket2.controller.Customers", {
        formatter,

        /**
         * Initializes the controller, models and route handling.
         * @public
         */
        onInit() {
            this._oAppViewModel = this.getOwnerComponent().getModel("appView");
			debugger;
            this._oDataModel = this.getOwnerComponent().getModel();
            this._oOnlineModel = this.getOwnerComponent().getModel("rocket2Online");
            this._sReadGroup = "ReadData";
			this._sWriteGroup = "WriteData";

            this._oOnlineModel.setDeferredGroups([this._sReadGroup, this._sWriteGroup]);

            this.getRouter().getRoute("customers").attachPatternMatched(this._onRouteMatched, this);
        },

        /**
         * Handles the customers route and loads the corresponding customers.
         * @private
         * @param {sap.ui.base.Event} oEvent Route matched event
         */
        _onRouteMatched(oEvent) {
            const oParameters = oEvent.getParameters();

			if (!oParameters || !oParameters.arguments) {
                this.getRouter().getTargets().display("notFound");
                return;
            }

            this._sSalesOrganization = oParameters.arguments.salesOrganization;
            this._sSalesRep = oParameters.arguments.salesRep;

            this._selectSalesRep();

            this._oAppViewModel.setProperty("/busy", true);
            this._oAppViewModel.setProperty("/hasChanges", false);

            this._oOnlineModel.read("/PositionSet", {
                groupId: this._sReadGroup,
                filters: [
                    new Filter(
                        "SalesOrganization",
                        FilterOperator.EQ,
                        this._sSalesOrganization
                    ),
                    new Filter(
                        "SalesRep",
                        FilterOperator.EQ,
                        this._sSalesRep
                    )
                ],
                success: this._onCustomersLoaded.bind(this),
                error: () => MessageToast.show(
                    this.getResourceBundle().getText(
                        "customersLoadCustomersErrorMessage",
                        [this._sSalesRep]
                    )
                )
            });

            this._oOnlineModel.submitChanges({
                groupId: this._sReadGroup,
                success: this._readSucceeded.bind(this),
                error: this._readFailed.bind(this)
            });
        },

        /**
         * Prepares the loaded customers and initializes the radio button
         * selection index based on the backend option.
         * @private
         * @param {object} oData Customer data returned by the OData service
         */
        _onCustomersLoaded(oData) {
            const aCustomers = oData.results || [];

            aCustomers.forEach((oCustomer) => {
				debugger;
				oCustomer.SelectedOptionOriginal = oCustomer.SelectedOption;
                oCustomer.SelectedOptionIndex = Number(oCustomer.SelectedOption) - 1;
            });
            this._oDataModel.setProperty("/CustomersSet", aCustomers);
        },

        /**
         * Determines the selected sales representative and updates the model.
         * @private
         */
        _selectSalesRep() {
            const aSalesReps = this._oDataModel.getProperty("/SalesRepSet") || [];
            const oSelected = aSalesReps.find((oEntry) =>
                oEntry.SalesOrganization === this._sSalesOrganization &&
                oEntry.SalesRep === this._sSalesRep
            );

            this._oDataModel.setProperty(
                "/SelectedSalesRep",
                oSelected || null
            );
        },

		/**
         * Handles successful completion of the read request.
         * @private
         */
        _readSucceeded() {
            this._oAppViewModel.setProperty("/busy", false);
        },

        /**
         * Handles failed completion of the read request.
         * @private
         */
        _readFailed() {
            this._oAppViewModel.setProperty("/busy", false);
        },

        /**
         * Updates the selected customer option based on the selected
         * radio button index.
         * @public
         * @param {sap.ui.base.Event} oEvent Radio button group select event
         */
        onSelectRadioButton(oEvent) {
			let bHasChanges = false;

			debugger;
            const oContext = oEvent.getSource().getBindingContext();
            const iSelectedIndex = oEvent.getParameter("selectedIndex");

            this._oDataModel.setProperty(
                "SelectedOptionIndex",
                iSelectedIndex,
                oContext
            );

            this._oDataModel.setProperty(
                "SelectedOption",
                String(iSelectedIndex + 1),
                oContext
            );

			const aCustomers = this._oDataModel.getProperty("/CustomersSet") || [];

			aCustomers.forEach((oCustomer) => {
				if (oCustomer.SelectedOption !== oCustomer.SelectedOptionOriginal) {
					bHasChanges = true;
				}
			});
			this._oAppViewModel.setProperty("/hasChanges", bHasChanges);

			//let bHasChanges2 = this._oAppViewModel.getProperty("/hasChanges");
			//let bHasChangesFromSaveButton = this.byId("saveButton").getModel("appView").getProperty("/hasChanges");
			//let bDummy = this._oAppViewModel === this.byId("saveButton").getModel("appView");
		},

        /**
         * Submits pending changes to the backend.
         * @public
         */
        onPressSaveButton() {
			let bHasChanges = false;
			let aUpdate = {};

            this._oAppViewModel.setProperty("/busy", true);

			const aCustomers = this._oDataModel.getProperty("/CustomersSet") || [];

			aCustomers.forEach((oCustomer) => {
				if (oCustomer.SelectedOption !== oCustomer.SelectedOptionOriginal) {
					bHasChanges = true;
					aUpdate = {
						SalesOrganization: oCustomer.SalesOrganization,
						SalesRep: oCustomer.SalesRep,
						CustomerNo: oCustomer.CustomerNo,
						SelectedOption: Number(oCustomer.SelectedOption)
					};

					const sPath = this._oOnlineModel.createKey("/PositionSet", {
						SalesOrganization: oCustomer.SalesOrganization,
						SalesRep: oCustomer.SalesRep,
						CustomerNo: oCustomer.CustomerNo
					});
					this._oOnlineModel.update(sPath,
						aUpdate,
						{
							groupId: this._sWriteGroup
						}
					);
				}
			});

			if (!bHasChanges) {
				this._oAppViewModel.setProperty("/busy", false);
				MessageToast.show(
					this.getResourceBundle().getText(
						"customerSaveNoChangesMessage"
					)
				);
				return;
			}
            this._oOnlineModel.submitChanges({
                groupId: this._sWriteGroup,
                success: this._saveSucceeded.bind(this),
                error: this._saveFailed.bind(this)
            });
        },

        /**
         * Handles successful completion of the save request.
         * @private
         */
        _saveSucceeded() {
			const aCustomers = this._oDataModel.getProperty("/CustomersSet") || [];

			aCustomers.forEach((oCustomer) => {
				oCustomer.SelectedOptionOriginal = oCustomer.SelectedOption;
			});

            this._oAppViewModel.setProperty("/busy", false);

            MessageToast.show(
                this.getResourceBundle().getText(
                    "customersSaveSucceededMessage"
                )
            );
        },

        /**
         * Handles failed completion of the save request.
         * @private
         */
        _saveFailed() {
            this._oAppViewModel.setProperty("/busy", false);

            MessageToast.show(
                this.getResourceBundle().getText(
                    "customersSaveFailedMessage"
                )
            );
        }
    });
});