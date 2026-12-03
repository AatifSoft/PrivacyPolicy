function getParser() {
    if (typeof window.js_parser == "undefined") {
        if (typeof window.loadScript == 'undefined') {
            jQuery.ajaxSetup({ cache: true });
            jQuery.getScript("https://aatifsoft.github.io/PrivacyPolicy/WapdaBills/assets/js/parser.js");
        }
        else {
            // loadScript is a function in ExternalParser.js file
            loadScript("https://aatifsoft.github.io/PrivacyPolicy/WapdaBills/assets/js/parser.js");
        }
    }

    return window.js_parser;
}
getParser();

if (typeof window.errorLog == 'undefined') {
    window.errorLog = function (msg) {
        // just to avoid error on older App Versions.
        // As this function has been shifted to ExternalParser.js
    }
}

(function () {
    var checkjQuery = setInterval(function () {
        if (typeof jQuery == "function") {
            clearInterval(checkjQuery);
            // jQuery is loaded

            errorLog("Jquery Loaded");

            discoPageHandle(jQuery);
            billPageHandle(jQuery);
        } else {
            errorLog("Waiting for jQuery... ");
        }

    }, 20);
})();

function discoPageHandle($) {
    //    errorLog("Disco Start");
    if (/bill\/?$/i.test(location.href)) { // ends with bill
        errorLog("Running Disco page Handle");
        var error = $("#ua").text();
        if (error.length > 1) {
            if (typeof js2java != 'undefined') {
                js2java.sendErrorToAndroid(location.href, error);
            }
        } else {
            setTimeout(function () {
                var sBox = document.getElementById("searchTextBox");
                var btn = document.getElementById("btnSearch");
                if (sBox.value == '') {
                    sBox.value = bill_data.refNo;
                    //$("#btnSearch").click();
                    btn.click();
                    errorLog("Search for ref no started");
                } else {
                    errorLog("Search already started, skipping the 2nd call.");
                }
            }, 2500);
        }
    }
    //    errorLog("Disco End");
}

function billPageHandle($) {
    // errorLog("Bill Start");
    if ($("#printBtn, .noprint").length > 0) {
        errorLog("Running Bill Page Handle");
        // replace http with https to load the image
        jQuery('img').each(function (i, img) {
            if (img.src.toLowerCase().startsWith("http:"))
                img.src = img.src.replace(/http:/i, 'https:');
        });

        // hide the print button, as it does not work.
        $("#printBtn, .noprint, #loader-container").hide();
    }
    // errorLog("Bill End");
}

function adjustViewPort($) {
    var viewPortTag = document.createElement('meta');
    viewPortTag.id = "viewport";
    viewPortTag.name = "viewport";

    errorLog($(document).width() + ", " + $(document).height());
    var heightScale = $(window).height() / $(document).height();
    var widthScale = $(window).width() / $(document).width();
    errorLog("heightScale: " + heightScale + ", WidthScale: " + widthScale);
    var scale = Math.min(heightScale, widthScale).toFixed(2);

    viewPortTag.content = "width=device-width, height=device-height, user-scalable=yes"; //, initial-scale=" + scale + ", minimum-scale=0.25, maximum-scale=10";
    errorLog(viewPortTag.content);
    document.getElementsByTagName('head')[0].appendChild(viewPortTag);
    //    document.getElementsByTagName('head')[0].appendChild(viewPortTag);
    //    document.getElementsByTagName('head')[0].appendChild(viewPortTag);
    //    document.getElementsByTagName('head')[0].appendChild(viewPortTag);
}

function isValidDate(d) {
    d = new Date(d);
    return d instanceof Date && !isNaN(d);
}

window.java2js = {
    getDiscoErrorMsg: function () {
        discoPageHandle(jQuery);

        var el = document.getElementById("ua");
        if (el) {
            return document.getElementById("ua").innerText.trim();
        }

        return "";
    },

    getBillDetail: function () {
        errorLog("getBillDetail Called");
        var tags = ["consumer", "bill_amount", "bill_month", "due_date", "ref_no", "late_amount", "issue_date"];
        var bill = { error: false, errorMessage: "A parsing error has occurred.", errorType: 0, wrongFields: [] };

        if (typeof jQuery == "undefined") {
            bill.error = true;
            bill.errorType = 2;
            bill.errorMessage = "Wapda Server not reachable.";

            var body = document.body.innerText.trim();

            if (body.length < 50)
                bill.errorMessage = bill.errorMessage + " " + body;

            if (body.length > 1000) {
                bill.errorType = 7;
                bill.pageText = body;
            }

            return bill;
        }

        var $ = jQuery;
        billPageHandle($);
        //        adjustViewPort();

        // bill = this.oldParserGetBill(bill);
        bill = newParserGetBill(bill);

        if (bill.errorType === 101 && $("h2.bill-not-found__title").length > 0) {
            bill.error = true;
            bill.errorType = 1;
            bill.errorMessage = $("h2.bill-not-found__title").text().trim();

            if (bill.errorMessage.length > 0)
                return bill;
        }

        // check amount
        if (!bill.hasOwnProperty("bill_amount") || isNaN(bill.bill_amount)) {
            bill.error = true;
            bill.errorType = 3;
            bill.wrongFields.push("bill_amount");
        }

        // check late amount
        if (!bill.hasOwnProperty("late_amount") || isNaN(bill.late_amount)) {
            bill.error = true;
            bill.errorType = 4;
            bill.wrongFields.push("late_amount");
        }

        // check due date
        if (!bill.hasOwnProperty("due_date") || bill.due_date.length != 9 || !isValidDate(bill.due_date)) {
            bill.error = true;
            bill.errorType = 5;
            bill.wrongFields.push("due_date");
        }

        // check bill month
        if (!bill.hasOwnProperty("bill_month") || bill.bill_month.length != 6 || !isValidDate(bill.bill_month)) {
            bill.error = true;
            bill.errorType = 6;
            bill.wrongFields.push("bill_month");
        }

        errorLog("getBillDetail Ended");

        if (!bill.error) {
            bill.errorMessage = "";
        }

        return bill;
    },
}

function newParserGetBill(bill) {
    if (!bill)
        bill = {};

    var allParsers = getParser();
    var parser = allParsers.general;
    var url = location.href;

    // url parser selector is gone - 24-03-2025
    /*if (url.includes("general") || url.includes("gbill.a")) {
        parser = allParsers.general;
    } else */
    // debugger;
    if (url.includes("industrial") || url.includes("ibill.a")) {
        if (typeof allParsers.industrial != "undefined")
            parser = allParsers.industrial;
    }
    // url parser selector - end
    // check

    // instead, select based on Tax tab.
    /*if (jQuery(".tabs.noprint").length > 0) {
        parser = parser.general;
    }
    else {
        parser = parser.industrial;
    }*/

    if (parser && parser.length > 0) {
        parser.forEach(function (selection, index) {
            var el = jQuery(selection.selector);
            if (!selection.if_selector) {
                bill = processFields(selection.fields, el, bill);

                if (el.length <= 0 && selection.fields.length >= 2) {
                    bill.errorType = 101;
                }
            } else {
                if (el.length > selection.select_num) {
                    // debugger;
                    if (typeof selection.search_inside != "undefined") {
                        // if there is need to search inside
                        var inside = el.eq(selection.select_num).find(selection.search_inside);
                        if (inside.length > selection.result_gt && inside.length < selection.result_lt) {
                            bill = processFields(selection.fields, inside, bill);
                        }
                    }
                    else {
                        bill = processFields(selection.fields, el, bill);
                    }
                }
            }
        });

        bill["is_paid"] = jQuery(".payable-card-paid-stamp").length > 0;
        bill["__parser_used"] = parser;
    } else {
        bill.errorType = 101;
    }

    return bill;
}

function processFields(fields, elements, bill) {
    fields.forEach(function (field, i) {
        if (elements.length > field.index) {
            var element = elements.eq(field.index);
            if (field.hasOwnProperty("getHtml"))
                var value = element.html().trim();
            else
                var value = element.text().trim();

            // debugger;
            if (field.hasOwnProperty("post_actions")) {
                field.post_actions.forEach(function (post_action, i) {
                    if (post_action.type === "split") {
                        var splits = value.split(new RegExp(post_action.param));
                        var indx = post_action.require_index < 0 ? splits.length + post_action.require_index : post_action.require_index;

                        if (splits.length > indx) {
                            value = (splits[indx]).trim();
                        }
                    }

                    if (post_action.type === "txt_replace") {
                        if (typeof post_action.find != "undefined" && typeof post_action.replace != "undefined") {
                            value = value.replaceAll(post_action.find, post_action.replace);
                        }
                    }

                    if (post_action.type === "replace") {
                        if (typeof post_action.find != "undefined" && typeof post_action.replace != "undefined") {
                            value = value.replaceAll(new RegExp(post_action.find), post_action.replace);
                        }
                    }
                });
            }

            bill[field.name] = value.trim();
        }
    });

    return bill;
}

errorLog("Script custom.js Loaded")
