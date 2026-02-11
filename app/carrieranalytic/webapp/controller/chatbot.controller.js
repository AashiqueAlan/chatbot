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
            if (oEvent.getParameter("value")) {
                sValue = oEvent.getParameter("value");
            }
            // If triggered by Send button
            else {
                sValue = this.byId("chatInput").getValue();
            }

            if (!sValue || !sValue.trim()) {
                return;
            }

            this.postMessage(sValue);
            this.byId("chatInput").setValue("");
        },

        postMessage(sValue) {
            const oModel = this.getView().getModel("chatModel");
            const aMessages = oModel.getProperty("/messages");

            // Add User Message
            aMessages.push({
                sender: "Me",
                text: sValue
            });

            oModel.setProperty("/messages", aMessages);

            const oDialog = this.byId("chatDialog");
            oDialog.setBusy(true);

            // Simulate backend delay
            setTimeout(() => {

                let sResponse = "";

                const sQuery = sValue.toLowerCase();

                if (sQuery.includes("total")) {
                    sResponse = "Total inspections = 245";
                }
                else if (sQuery.includes("accepted")) {
                    sResponse = "Accepted = 210\nRejected = 35";
                }
                else if (sQuery.includes("reason")) {
                    sResponse = "Top rejection reason: Damaged packaging";
                }
                else if (sQuery.includes("carrier")) {
                    sResponse = "Top rejected carrier: DHL";
                }
                else if (sQuery.includes("rate")) {
                    sResponse = "Previous rejection rate = 14%";
                }
                else {
                    sResponse = "Sorry,I am not trained for that.";
                }

                aMessages.push({
                    sender: "AI Assistant",
                    text: sResponse
                });

                oModel.setProperty("/messages", aMessages);
                oDialog.setBusy(false);

                setTimeout(() => {
                    const oScroll = this.byId("chatScroll");
                    if (oScroll) {
                        oScroll.scrollTo(0, 1000);
                    }
                }, 100);

            }, 800); // simulate delay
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