// HR Assistant: the profile of the HR Agent for the shared assistant widget. All behavior is in
// FCC_FinanceAssistantControl.js; only what differs for HR belongs here. This script may run
// before or after that one.
(function (window) {
    'use strict';

    var NS = window.FCC_FinanceAssistant = window.FCC_FinanceAssistant || {};
    var profiles = NS.profiles = NS.profiles || {};

    // Suggested prompts of the HR playbooks, each with the HR Agent roles it is offered to. The
    // role names are those that D365 reports for the user in the current company. Offering a
    // prompt grants nothing: the agent's tools check the role again. A text that ends with a
    // space leaves a choice, such as dates, to the user.
    var EMPLOYEE = ['Employee'];
    var MANAGER = ['Manager'];
    var HR = ['HRReader'];
    var RECRUITER = ['Recruiter'];
    var EXECUTIVE = ['Executive'];
    var REPORTING = ['HRReader', 'Recruiter', 'Payroll', 'Compensation', 'Executive'];

    var ACTIONS = [
        [EMPLOYEE, 'Check my leave balance', 'Check my leave balance in company {company} as of {date}.'],
        [EMPLOYEE, 'Apply for leave', 'I want to apply for leave in company {company} from '],
        [EMPLOYEE, 'Show my payslips', 'Show my payslips in company {company}.'],
        [EMPLOYEE, 'My benefits', 'Show my benefits in company {company}.'],
        [EMPLOYEE, 'My reimbursement status', 'Show the status of my reimbursement requests in company {company}.'],
        [MANAGER, 'Team leave calendar', 'Show my team leave calendar in company {company} starting {date}.'],
        [MANAGER, 'Team skills', 'Show the skills of my team in company {company}.'],
        [MANAGER, 'Team performance summary', 'Give me a performance summary of my team in company {company} as of {date}.'],
        [MANAGER, 'My approval queue', 'Show the requests waiting for my approval in company {company}.'],
        [MANAGER, 'Team skill assessment', 'Assess the skills of my team in company {company} from the recorded skills and training.'],
        [HR, 'Attrition analysis', 'Run an attrition analysis for company {company} for the period from '],
        [HR, 'Workforce planning', 'Help me with workforce planning for company {company} as of {date}.'],
        [['HRBusinessPartner'], 'Open employee relations requests', 'Show the open employee relations requests in company {company}.'],
        [HR, 'Talent and succession risk', 'Review talent and succession risk for company {company} as of {date}.'],
        [RECRUITER, 'Open requisitions', 'Show the open requisitions in company {company}.'],
        [RECRUITER, 'Hiring pipeline', 'Show the hiring pipeline for company {company} as of {date}.'],
        [RECRUITER, 'Candidate qualifications', 'Show candidate qualifications in company {company} for '],
        [RECRUITER, 'Request an interview slot', 'Request an interview slot in company {company} for '],
        [EXECUTIVE, 'Headcount dashboard', 'Show the headcount dashboard for company {company} as of {date}.'],
        [EXECUTIVE, 'Workforce health', 'Summarize workforce health for company {company} as of {date}.'],
        [EXECUTIVE, 'Executive briefing', 'Prepare an executive HR briefing for company {company} as of {date}.'],
        [EXECUTIVE, 'Diversity metrics', 'Show the diversity metrics for company {company} as of {date}.'],
        [REPORTING, 'Generate Excel report', 'Generate an Excel report for company {company} about '],
        [REPORTING, 'Generate PDF report', 'Generate a PDF report for company {company} about '],
        [REPORTING, 'Export CSV', 'Export a CSV file for company {company} of '],
        [['HRReader', 'Executive'], 'Download workforce summary', 'Generate a downloadable workforce summary for company {company} as of {date}.']
    ];

    profiles.hr = {
        elementId: 'fcc-hr-assistant',
        className: 'fcc-hra',
        storagePrefix: 'fcc-hra',
        slot: 1,
        imagePrefix: 'FCC_HrAssistant',
        authPage: 'FCC_HrAssistantAuth.htm',
        title: 'HR Assistant',
        agentName: 'HR Agent',
        // Texts in other languages come from the shared script's generated table; these are English.
        textKey: 'hr',
        greeting: 'Hello! I am the **HR Assistant**. I can help with HR questions, such as leave, pay statements, team information, and HR requests, as far as your HR roles allow. I cannot change HR records; a request that you confirm is recorded in D365 for a person to decide.',
        placeholder: 'Ask an HR question\u2026',
        footer: 'Confidential HR data. Check answers in D365 before relying on them.',
        quickActions: function (config, date, language) {
            var held = String(config.roles || '').split(',');
            // Read when used: this file may run before the shared script that holds the texts.
            var set = NS.text && NS.text.profiles.hr;
            var shown = set && set[language] && set[language].actions;
            return ACTIONS.map(function (action, index) {
                var words = shown ? shown[index] : { label: action[1], text: action[2] };
                return { roles: action[0], entry: [words.label, words.text.replace('{company}', config.companyId).replace('{date}', date)] };
            }).filter(function (item) {
                return item.roles.some(function (role) { return held.indexOf(role) >= 0; });
            }).map(function (item) {
                return item.entry;
            });
        }
    };
})(window);
