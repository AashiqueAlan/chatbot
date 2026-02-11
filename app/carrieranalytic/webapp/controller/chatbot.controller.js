sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ushell/Container"
], (Controller, JSONModel, Container) => {
    "use strict";

    return Controller.extend("carrieranalytic.controller.chatbot", {

        onInit() {



            const oChatModel = new JSONModel({
                messages: [],
                userName: "User"
            });

            this.getView().setModel(oChatModel, "chatModel");
            this._loadUserInfo();
        },

        async _loadUserInfo() {

            try {
                if (Container) {
                    const oUserInfo = await Container.getServiceAsync("UserInfo");
                    console.log(oUserInfo);
                    const sName = oUserInfo.getFirstName() || oUserInfo.getId();

                    this.getView().getModel("chatModel")
                        .setProperty("/userName", sName);
                }
            } catch (error) {
                console.warn("UserInfo service not available", error);
            }
        },
        onOpenChat() {
            const oDialog = this.byId("chatDialog");
            const oModel = this.getView().getModel("chatModel");

            if (oModel.getProperty("/messages").length === 0) {
                oModel.setProperty("/messages", [{
                    sender: "AI Assistant",
                    text: "Hello " + oModel.getProperty("/userName") + " 👋\nHow can I help?",
                }]);
            }

            oDialog.open();
        },


        onSuggestedQuestionPress(oEvent) {
            const sQuestion = oEvent.getSource().getText();
            const oInput = this.byId("chatInput");
            oInput.setValue(sQuestion);

            // Automatically send the question
            // this.postMessage(sQuestion);
        },
        onPostMessage(oEvent) {

            let sValue = "";

            // If triggered by Input submit
            if (oEvent.getParameter && oEvent.getParameter("value")) {
                sValue = oEvent.getParameter("value");
            }
            // If triggered by button press
            else {
                sValue = this.byId("chatInput").getValue();
            }

            if (!sValue || !sValue.trim()) {
                return;
            }

            this.postMessage(sValue);

            this.byId("chatInput").setValue("");
        },

        _removeTyping() {
            const oChatModel = this.getView().getModel("chatModel");
            const aMessages = oChatModel.getProperty("/messages")
                .filter(m => !m.typing);

            oChatModel.setProperty("/messages", aMessages);
        },

        postMessage(sValue) {

            const oView = this.getView();
            const oChatModel = oView.getModel("chatModel");
            const aMessages = oChatModel.getProperty("/messages");

            //  Add User Message (Right side)
            aMessages.push({
                sender: "Me",
                text: sValue
            });
            // Add temporary typing message
            aMessages.push({
                sender: "AI Assistant",
                typing: true
            });


            oChatModel.setProperty("/messages", aMessages);

            const oDialog = this.byId("chatDialog");
            // oDialog.setBusy(true);

            const oODataModel = this.getOwnerComponent().getModel();

            // Hardcoded dates (as you said for now)
            const sStartDate = "datetime'2025-11-07T00:00:00'";
            const sEndDate = "datetime'2025-11-30T00:00:00'";

            const sFilter = `StartDate eq ${sStartDate} and EndDate eq ${sEndDate}`;

            oODataModel.read("/InspectionSummarySet", {
                urlParameters: {
                    "$filter": sFilter
                },
                success: (oData) => {
                    if (!oData.results || !oData.results.length) {
                        this._removeTyping();
                        this._addBotMessage("No data found.");
                        // oDialog.setBusy(false);
                        return;
                    }

                    const oSummary = oData.results[0];

                    let sResponse = this._buildResponse(sValue, oSummary);

                    this._removeTyping();

                    this._addBotMessage(sResponse);

                    // oDialog.setBusy(false);
                    this._scrollToBottom();
                },
                error: () => {
                    this._removeTyping();
                    this._addBotMessage("Backend error. Please try again.");
                    this._scrollToBottom();
                }
            });
        },
        _buildResponse(sValue, oSummary) {

            const sQuery = sValue.toLowerCase();

            if (sQuery.includes("total")) {
                return "Total inspections = " + oSummary.TotalInspections;
            }

            if (sQuery.includes("accepted")) {
                return "Accepted = " + oSummary.AcceptedCount +
                    "\nRejected = " + oSummary.RejectedCount;
            }

            if (sQuery.includes("reason")) {
                return "Top rejection reasons:\n" + oSummary.TopRejectedReason;
            }

            if (sQuery.includes("carrier")) {
                return "Top rejected carriers:\n" + oSummary.TopRejectedCarrierLine;
            }

            if (sQuery.includes("previous")) {
                return "Previous rejection rate = " + oSummary.PrevRejectionRate + "%";
            }

            return "I couldn't understand the question.";
        },
        _scrollToBottom() {
            const oScroll = this.byId("chatScroll");
            setTimeout(() => {
                oScroll.scrollTo(0, oScroll.getScrollDelegate().getMaxScrollTop());
            }, 100);
        },

        _addBotMessage(sText) {

            const oChatModel = this.getView().getModel("chatModel");
            const aMessages = oChatModel.getProperty("/messages");

            aMessages.push({
                sender: "AI Assistant",
                text: sText
            });

            oChatModel.setProperty("/messages", aMessages);
            this._scrollToBottom();
        },


        onOpenSuggestionPopover: function (oEvent) {
            const oPopover = this.byId("suggestionPopover");
            oPopover.openBy(oEvent.getSource());
        },
        onSuggestionItemPress: function (oEvent) {
            const sText = oEvent.getSource().getTitle();

            this.byId("chatInput").setValue(sText);

            this.byId("suggestionPopover").close();
        }


    });
});