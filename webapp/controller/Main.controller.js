sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/m/Dialog",
    "sap/m/Input",
    "sap/m/Button",
    "sap/m/VBox",
    "sap/m/Label",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator"
], (Controller, MessageToast, MessageBox, Dialog, Input, Button, VBox, Label, JSONModel, Filter, FilterOperator) => {

    "use strict";

    return Controller.extend("com.learning.employeemanagement.controller.Main", {

        // Initialize Models
        onInit() {

            const employeeModel = new JSONModel();

            this.getView().setModel(employeeModel);

            const savedEmployees = localStorage.getItem("employees");

            if (savedEmployees) {

                employeeModel.setData(JSON.parse(savedEmployees));

            } else {

                const jsonUrl = sap.ui.require.toUrl(
                    "com/learning/employeemanagement/model/employee.json"
                );

                employeeModel.loadData(jsonUrl);

            }

            // Selected Employee Model
            const selectedEmployeeModel = new JSONModel({});

            this.getView().setModel(
                selectedEmployeeModel,
                "selectedEmployee"
            );

            // Summary Model
            const summaryModel = new JSONModel({
                totalEmployees: 0,
                totalDepartments: 0,
                totalRecords: 0
            });

            this.getView().setModel(summaryModel, "summary");

            if (savedEmployees) {

                this._updateSummary();

            } else {

                employeeModel.attachRequestCompleted(() => {
                    this._updateSummary();
                });

            }

        },


        // Update Dashboard Summary Cards
        _updateSummary() {

            const employeeModel = this.getView().getModel();

            const employees = employeeModel.getProperty("/employees") || [];

            const departments = [
                ...new Set(
                    employees.map(employee => employee.department)
                )
            ];

            const summaryModel = this.getView().getModel("summary");

            summaryModel.setData({
                totalEmployees: employees.length,
                totalDepartments: departments.length,
                totalRecords: employees.length
            });

        },


        // Search Employees
        onSearchEmployees(oEvent) {

            const searchValue =
                oEvent.getParameter("newValue") || "";

            const employeeList = this.byId("employeeList");

            const binding = employeeList.getBinding("items");

            if (!searchValue.trim()) {

                binding.filter([]);

                return;

            }

            const searchFilter = new Filter({

                filters: [

                    new Filter(
                        "name",
                        FilterOperator.Contains,
                        searchValue
                    ),

                    new Filter(
                        "department",
                        FilterOperator.Contains,
                        searchValue
                    ),

                    new Filter(
                        "designation",
                        FilterOperator.Contains,
                        searchValue
                    )

                ],

                and: false

            });

            binding.filter([searchFilter]);

        },


        // Select Employee
        onEmployeeSelect(oEvent) {

            const selectedItem = oEvent.getParameter("listItem");

            if (!selectedItem) {
                return;
            }

            const context = selectedItem.getBindingContext();

            const employeeData = context.getObject();

            this._selectedEmployeePath = context.getPath();

            this.getView()
                .getModel("selectedEmployee")
                .setData({ ...employeeData });

            MessageToast.show(
                "Selected Employee: " + employeeData.name
            );

        },


        // Save Employee Changes
        onSaveEmployee() {

            if (!this._selectedEmployeePath) {

                MessageToast.show(
                    "Please select an employee first!"
                );

                return;

            }

            const selectedEmployee = this.getView()
                .getModel("selectedEmployee")
                .getData();

            const employeeModel = this.getView().getModel();

            employeeModel.setProperty(
                this._selectedEmployeePath,
                selectedEmployee
            );

            this._saveEmployeesToStorage();

            this._updateSummary();

            MessageToast.show(
                selectedEmployee.name + " updated successfully!"
            );

        },


        // Save Data to Local Storage
        _saveEmployeesToStorage() {

            const employeeModel = this.getView().getModel();

            const employeeData = employeeModel.getData();

            localStorage.setItem(
                "employees",
                JSON.stringify(employeeData)
            );

        },


        // Add New Employee
        onAddEmployee() {

            const nameInput = new Input({
                placeholder: "Enter employee name",
                width: "100%"
            });

            const idInput = new Input({
                placeholder: "Enter employee ID",
                type: "Number",
                width: "100%"
            });

            const departmentInput = new Input({
                placeholder: "Enter department",
                width: "100%"
            });

            const designationInput = new Input({
                placeholder: "Enter designation",
                width: "100%"
            });


            // Dialog Form
            const employeeForm = new VBox({

                width: "100%",

                items: [

                    new Label({
                        text: "Employee Name",
                        labelFor: nameInput
                    }),

                    nameInput,

                    new Label({
                        text: "Employee ID",
                        labelFor: idInput
                    }),

                    idInput,

                    new Label({
                        text: "Department",
                        labelFor: departmentInput
                    }),

                    departmentInput,

                    new Label({
                        text: "Designation",
                        labelFor: designationInput
                    }),

                    designationInput

                ]

            });


            // Add Employee Dialog
            const addDialog = new Dialog({

                title: "Add New Employee",

                contentWidth: "28rem",

                stretchOnPhone: true,

                content: [
                    employeeForm
                ],

                beginButton: new Button({

                    text: "Add Employee",

                    type: "Emphasized",

                    press: () => {

                        const name = nameInput.getValue().trim();

                        const employeeIdValue =
                            idInput.getValue().trim();

                        const employeeId = Number(employeeIdValue);

                        const department =
                            departmentInput.getValue().trim();

                        const designation =
                            designationInput.getValue().trim();


                        // Validate Employee Details
                        if (
                            !name ||
                            !employeeIdValue ||
                            !department ||
                            !designation ||
                            !Number.isFinite(employeeId)
                        ) {

                            MessageToast.show(
                                "Please enter valid employee details!"
                            );

                            return;

                        }


                        const employeeModel = this.getView().getModel();

                        const employees =
                            employeeModel.getProperty("/employees") || [];


                        // Create New Employee Object
                        const newEmployee = {

                            name: name,

                            employeeId: employeeId,

                            department: department,

                            designation: designation

                        };


                        employees.push(newEmployee);

                        employeeModel.setProperty(
                            "/employees",
                            employees
                        );

                        this._saveEmployeesToStorage();

                        this._updateSummary();

                        MessageToast.show(
                            "Employee added successfully!"
                        );

                        addDialog.close();

                    }

                }),


                endButton: new Button({

                    text: "Cancel",

                    press: () => addDialog.close()

                })

            });


            this.getView().addDependent(addDialog);

            addDialog.open();

        },


        // Delete Employee
        onDeleteEmployee() {

            if (!this._selectedEmployeePath) {

                MessageToast.show(
                    "Please select an employee first!"
                );

                return;

            }


            const employeeModel = this.getView().getModel();

            const employees =
                employeeModel.getProperty("/employees");


            const index = Number(
                this._selectedEmployeePath.split("/").pop()
            );


            const selectedEmployee = this.getView()
                .getModel("selectedEmployee")
                .getData();


            MessageBox.confirm(

                "Are you sure you want to delete " +
                selectedEmployee.name + "?",

                {

                    title: "Confirm Deletion",

                    onClose: (oAction) => {

                        if (oAction === MessageBox.Action.OK) {

                            employees.splice(index, 1);

                            employeeModel.setProperty(
                                "/employees",
                                employees
                            );

                            this._saveEmployeesToStorage();

                            this._updateSummary();

                            this.getView()
                                .getModel("selectedEmployee")
                                .setData({});

                            this._selectedEmployeePath = null;

                            MessageToast.show(
                                "Employee deleted successfully!"
                            );

                        }

                    }

                }

            );

        }

    });

});